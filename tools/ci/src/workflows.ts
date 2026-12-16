/**
 * Static checks for GitHub Actions workflows and composite actions (TDD §26 "Actions pinning";
 * task R-06). Every rule is an error:
 *
 * - every remote `uses:` is pinned to a full 40-character commit SHA with a `# vX.Y.Z` comment;
 *   container and `docker://` images are pinned to a `sha256` digest;
 * - `pull_request_target` is never used (it runs with secrets on fork code);
 * - each workflow declares top-level `permissions`, and they grant no `write` (jobs ask for
 *   what they need);
 * - `run:` scripts do not expand attacker-controlled event fields (`${{ github.event.pull_request.title }}`
 *   and friends): pass them through `env:` instead;
 * - nothing that looks like a credential is written into a workflow.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

import { parse } from 'yaml';

export interface Finding {
  file: string;
  line?: number;
  message: string;
}

const SHA_PIN = /^[\w.-]+\/[\w.-]+(?:\/[\w./-]+)?@[0-9a-f]{40}$/;
const VERSION_COMMENT = /#\s*v?\d+(?:\.\d+){0,2}\S*\s*$/;
const DIGEST = /@sha256:[0-9a-f]{64}$/;

/** Event fields a pull-request author or commenter controls. */
const UNTRUSTED = [
  /github\.event\.pull_request\.(?:title|body|head\.ref|head\.label|head\.repo\.description)/,
  /github\.event\.(?:issue|comment|review|review_comment|discussion)\.(?:title|body)/,
  /github\.event\.commits|github\.event\.head_commit\.(?:message|author)/,
  /github\.head_ref/,
  /github\.event\.label\.name/,
];

const CREDENTIALS = [
  /\bnpm_[A-Za-z0-9]{36}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{36,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{40,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
];

type Yaml = Record<string, unknown>;

function lineOf(text: string, index: number): number {
  return text.slice(0, index).split('\n').length;
}

/** Checks the raw text: pins, credentials and untrusted expressions in `run:` blocks. */
function checkText(file: string, text: string): Finding[] {
  const findings: Finding[] = [];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const code = line.replace(/^\s*#.*$/, '');
    const uses = /^\s*-?\s*uses:\s*(['"]?)([^'"\s#]+)\1(.*)$/.exec(code);
    if (uses) {
      const ref = uses[2]!;
      if (ref.startsWith('./')) return;
      if (ref.startsWith('docker://')) {
        if (!DIGEST.test(ref))
          findings.push({ file, line: i + 1, message: `${ref} is not pinned to a sha256 digest` });
        return;
      }
      if (!SHA_PIN.test(ref)) {
        findings.push({ file, line: i + 1, message: `${ref} is not pinned to a full commit SHA` });
      } else if (!VERSION_COMMENT.test(uses[3] ?? '')) {
        findings.push({ file, line: i + 1, message: `${ref} has no "# vX.Y.Z" version comment` });
      }
    }
    for (const re of CREDENTIALS) {
      if (re.test(line))
        findings.push({ file, line: i + 1, message: 'looks like a hard-coded credential' });
    }
  });
  return findings;
}

function walkSteps(doc: Yaml, visit: (step: Yaml, where: string) => void): void {
  const runs = doc.runs as Yaml | undefined;
  for (const step of (runs?.steps as Yaml[] | undefined) ?? []) visit(step, 'runs');
  for (const [id, job] of Object.entries((doc.jobs as Record<string, Yaml> | undefined) ?? {})) {
    for (const step of (job.steps as Yaml[] | undefined) ?? []) visit(step, `jobs.${id}`);
  }
}

function hasWrite(permissions: unknown): boolean {
  if (permissions === 'write-all') return true;
  if (permissions && typeof permissions === 'object') {
    return Object.values(permissions).some((v) => v === 'write');
  }
  return false;
}

function triggers(on: unknown): string[] {
  if (typeof on === 'string') return [on];
  if (Array.isArray(on)) return on.map(String);
  if (on && typeof on === 'object') return Object.keys(on);
  return [];
}

/** Checks one workflow or composite action file. */
export function checkWorkflow(file: string, text: string): Finding[] {
  const findings = checkText(file, text);
  let doc: Yaml;
  try {
    doc = parse(text) as Yaml;
  } catch (error) {
    return [...findings, { file, message: `invalid YAML: ${(error as Error).message}` }];
  }
  if (!doc || typeof doc !== 'object') return [...findings, { file, message: 'empty document' }];
  const isWorkflow = 'jobs' in doc;

  if (isWorkflow) {
    if (triggers(doc.on).includes('pull_request_target')) {
      findings.push({
        file,
        message: 'pull_request_target is not allowed (it runs fork code with secrets)',
      });
    }
    if (!('permissions' in doc)) {
      findings.push({ file, message: 'no top-level permissions (set them, read-only or {})' });
    } else if (hasWrite(doc.permissions)) {
      findings.push({ file, message: 'top-level permissions grant write; grant it per job' });
    }
    for (const [id, job] of Object.entries(doc.jobs as Record<string, Yaml>)) {
      const image =
        typeof job.container === 'string'
          ? job.container
          : (job.container as Yaml | undefined)?.image;
      if (typeof image === 'string' && !DIGEST.test(image)) {
        findings.push({
          file,
          message: `jobs.${id} container ${image} is not pinned to a sha256 digest`,
        });
      }
      for (const service of Object.values(
        (job.services as Record<string, Yaml> | undefined) ?? {},
      )) {
        const img = typeof service === 'string' ? service : service?.image;
        if (typeof img === 'string' && !DIGEST.test(img)) {
          findings.push({
            file,
            message: `jobs.${id} service ${img} is not pinned to a sha256 digest`,
          });
        }
      }
    }
  }

  walkSteps(doc, (step, where) => {
    const script = step.run;
    if (typeof script !== 'string') return;
    for (const match of script.matchAll(/\$\{\{([^}]*)\}\}/g)) {
      if (UNTRUSTED.some((re) => re.test(match[1]!))) {
        const index = text.indexOf(match[0]);
        findings.push({
          file,
          line: index >= 0 ? lineOf(text, index) : undefined,
          message: `${where}: "${match[0].trim()}" in run: is script injection; pass it through env:`,
        });
      }
    }
  });
  return findings;
}

/** Every workflow and composite action under `<root>/.github`. */
export function workflowFiles(root: string): string[] {
  const files: string[] = [];
  const workflows = join(root, '.github/workflows');
  if (existsSync(workflows)) {
    for (const f of readdirSync(workflows)) if (/\.ya?ml$/.test(f)) files.push(join(workflows, f));
  }
  const actions = join(root, '.github/actions');
  if (existsSync(actions)) {
    for (const dir of readdirSync(actions)) {
      for (const name of ['action.yml', 'action.yaml']) {
        if (existsSync(join(actions, dir, name))) files.push(join(actions, dir, name));
      }
    }
  }
  return files.sort();
}

export function checkWorkflows(root: string): Finding[] {
  return workflowFiles(root).flatMap((file) =>
    checkWorkflow(relative(root, file), readFileSync(file, 'utf8')),
  );
}

export function formatFindings(findings: Finding[]): string {
  return findings.map((f) => `${f.file}${f.line ? `:${f.line}` : ''}: ${f.message}\n`).join('');
}
