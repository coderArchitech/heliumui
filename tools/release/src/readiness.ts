/**
 * `pnpm release:readiness`: the release-candidate entry criteria the repository can verify
 * (docs/contributing/release-candidate.md). Read-only: it reads `wiki/Task.md` and the Custom
 * Elements Manifest and asks Changesets, and with `--full` also runs `pnpm codegen:check` and
 * `pnpm size`. Criteria that need people (the external audit, sign-offs, hardware runs) are
 * printed as reminders and never pass or fail here.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Exec } from './exec.ts';

/** Tasks that may still be open when the RC starts: R-12 is the RC itself; the others need people. */
export const OPEN_AT_RC = ['R-12', 'R-09', 'P0-02', 'P1-32'] as const;

export interface TaskRow {
  id: string;
  status: string;
}

/** Every task row of `wiki/Task.md` (`| ID | Task | Ref | Depends on | Status | Notes |`). */
export function parseTasks(markdown: string): TaskRow[] {
  const rows: TaskRow[] = [];
  for (const line of markdown.split('\n')) {
    if (!line.startsWith('|')) continue;
    const cells = line.split('|').map((c) => c.trim());
    const id = cells[1] ?? '';
    if (!/^[A-Z]+\d*-\d+$/.test(id)) continue;
    rows.push({ id, status: (cells[5] ?? '').replace(/`/g, '') });
  }
  return rows;
}

export interface ElementStatus {
  tag: string;
  status: string | undefined;
}

interface ManifestLike {
  modules?: { declarations?: { name?: string; tagName?: string; status?: string }[] }[];
}

/** `@status` of every custom element in the manifest, sorted by tag. */
export function elementStatuses(manifest: ManifestLike): ElementStatus[] {
  const out: ElementStatus[] = [];
  for (const mod of manifest.modules ?? []) {
    for (const d of mod.declarations ?? []) {
      if (d.tagName) out.push({ tag: d.tagName, status: d.status });
    }
  }
  return out.sort((a, b) => a.tag.localeCompare(b.tag));
}

/** `ok: null` means "not checked here": the detail says what to run or who decides. */
export interface Check {
  name: string;
  ok: boolean | null;
  detail: string[];
}

export function taskCheck(rows: TaskRow[], open: readonly string[] = OPEN_AT_RC): Check {
  const notDone = rows.filter((r) => r.status !== 'DONE' && !open.includes(r.id));
  const allowed = rows.filter((r) => r.status !== 'DONE' && open.includes(r.id));
  return {
    name: `Every task in wiki/Task.md is DONE except ${open.join(', ')}`,
    ok: rows.length > 0 && notDone.length === 0,
    detail: [
      ...(rows.length ? [] : ['no task rows found']),
      ...notDone.map((r) => `${r.id} is ${r.status || 'without a status'}`),
      ...(allowed.length
        ? [`still open (allowed): ${allowed.map((r) => `${r.id} ${r.status}`).join(', ')}`]
        : []),
    ],
  };
}

export function statusCheck(elements: ElementStatus[]): Check {
  const missing = elements.filter((e) => !e.status);
  return {
    name: 'Every element has @status',
    ok: elements.length > 0 && missing.length === 0,
    detail: elements.length
      ? missing.map((e) => `${e.tag} has no @status`)
      : ['no elements in the manifest: run pnpm build && pnpm codegen'],
  };
}

/** The elements not yet `stable`, grouped by status (information, not a criterion). */
export function notStable(elements: ElementStatus[]): Map<string, string[]> {
  const groups = new Map<string, string[]>();
  for (const { tag, status } of elements) {
    if (status === 'stable' || !status) continue;
    groups.set(status, [...(groups.get(status) ?? []), tag]);
  }
  return groups;
}

/** `changeset status --since=<ref>` exits 1 when a changed package has no changeset. */
export function changesetCheck(root: string, exec: Exec, since: string): Check {
  const name = `No changeset missing since ${since}`;
  const ref = exec('git', ['rev-parse', '--verify', '--quiet', since], { cwd: root });
  if (ref.status !== 0) {
    return {
      name,
      ok: null,
      detail: [`${since} not found; run: pnpm changeset status --since=<base branch>`],
    };
  }
  const result = exec('pnpm', ['-s', 'changeset', 'status', `--since=${since}`], { cwd: root });
  const lines = `${result.stdout}\n${result.stderr}`
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /changeset|missing|error/i.test(l) && !/^🦋 changeset v/.test(l));
  return {
    name,
    ok: result.status === 0,
    detail: result.status === 0 ? [] : lines.length ? lines : ['pnpm changeset status failed'],
  };
}

/** Runs a check command (`--full`), or says which command to run. */
export function commandCheck(
  root: string,
  exec: Exec,
  name: string,
  args: string[],
  run: boolean,
): Check {
  const command = `pnpm ${args.join(' ')}`;
  if (!run) return { name, ok: null, detail: [`not run; run: ${command} (or pass --full)`] };
  const result = exec('pnpm', args, { cwd: root });
  const tail = `${result.stdout}\n${result.stderr}`.trim().split('\n').slice(-5);
  return { name, ok: result.status === 0, detail: result.status === 0 ? [] : [command, ...tail] };
}

/** Entry criteria only people can confirm (docs/contributing/release-candidate.md). */
export const MANUAL_CRITERIA = [
  'R-09: every external-audit finding fixed or accepted (docs/accessibility/)',
  'R-10 sign-off: grid-100k-scroll re-run on a machine with GPU raster',
  'R-10 sign-off: render-1000-buttons measured on reference hardware, budget settled',
  'P0-02: product sign-off on PRD deltas D1-D7',
];

export interface ReadinessOptions {
  root: string;
  exec: Exec;
  since?: string;
  full?: boolean;
}

export interface Readiness {
  checks: Check[];
  elements: ElementStatus[];
  preMode: string | undefined;
}

export function readiness({ root, exec, since = 'origin/main', full = false }: ReadinessOptions) {
  const tasksPath = join(root, 'wiki/Task.md');
  const rows = existsSync(tasksPath) ? parseTasks(readFileSync(tasksPath, 'utf8')) : [];
  const manifestPath = join(root, 'packages/components/custom-elements.json');
  const elements = existsSync(manifestPath)
    ? elementStatuses(JSON.parse(readFileSync(manifestPath, 'utf8')) as ManifestLike)
    : [];
  const prePath = join(root, '.changeset/pre.json');
  const pre = existsSync(prePath)
    ? (JSON.parse(readFileSync(prePath, 'utf8')) as { mode?: string; tag?: string })
    : undefined;
  const checks: Check[] = [
    taskCheck(rows),
    statusCheck(elements),
    changesetCheck(root, exec, since),
    commandCheck(root, exec, 'Generated files are current', ['codegen:check'], full),
    commandCheck(root, exec, 'Size budgets pass', ['size'], full),
  ];
  return {
    checks,
    elements,
    preMode: pre ? `${pre.mode ?? '?'} (tag ${pre.tag ?? '?'})` : undefined,
  } satisfies Readiness;
}

const MARK = (ok: boolean | null) => (ok === true ? 'PASS' : ok === false ? 'FAIL' : 'TODO');

export function formatReadiness({ checks, elements, preMode }: Readiness): string {
  const lines = ['Release-candidate readiness (docs/contributing/release-candidate.md)', ''];
  for (const check of checks) {
    lines.push(`${MARK(check.ok)}  ${check.name}`);
    for (const d of check.detail) lines.push(`        ${d}`);
  }
  for (const manual of MANUAL_CRITERIA) lines.push(`TODO  ${manual} (people)`);
  lines.push('', `Changesets pre mode: ${preMode ?? 'not entered'}`, '');
  const groups = notStable(elements);
  const stable = elements.filter((e) => e.status === 'stable').length;
  lines.push(`Elements: ${elements.length} (${stable} stable)`);
  for (const [status, tags] of groups) {
    lines.push(`  ${status} (${tags.length}): ${tags.join(', ')}`);
  }
  const failed = checks.filter((c) => c.ok === false).length;
  lines.push(
    '',
    failed
      ? `${failed} verifiable criterion/criteria failed.`
      : 'Every verifiable criterion passes; the TODO items still need a person or a command.',
    '',
  );
  return lines.join('\n');
}
