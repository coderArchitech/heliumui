/**
 * Copies regenerated screenshot baselines from an artifact into the checkout (visual-update.yml,
 * TDD §21). The artifact was produced by a job that ran pull-request code, so nothing in it is
 * trusted: only regular PNG files at a baseline path are copied, everything else fails the run.
 */
import {
  copyFileSync,
  lstatSync,
  mkdirSync,
  openSync,
  readSync,
  closeSync,
  readdirSync,
} from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

/** `packages/<pkg>/src/**\/__visual__/<test file>/<name>-<engine>-<platform>.png` */
export const BASELINE_PATH =
  /^packages\/[a-z0-9-]+\/src\/(?:[A-Za-z0-9_.-]+\/)*__visual__\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+-(?:chromium|firefox|webkit)-linux\.png$/;

export function isBaselinePath(rel: string): boolean {
  return BASELINE_PATH.test(rel) && !rel.split('/').some((s) => s === '.' || s === '..');
}

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
export const MAX_BYTES = 2 * 1024 * 1024;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stat = lstatSync(path);
    if (stat.isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}

function isPng(path: string): boolean {
  const fd = openSync(path, 'r');
  try {
    const head = Buffer.alloc(8);
    readSync(fd, head, 0, 8, 0);
    return head.equals(PNG_MAGIC);
  } finally {
    closeSync(fd);
  }
}

/** Problems with the artifact; empty when every file is a baseline PNG at a baseline path. */
export function checkBaselines(from: string): { files: string[]; problems: string[] } {
  const files: string[] = [];
  const problems: string[] = [];
  for (const path of walk(from)) {
    const rel = relative(from, path).split(sep).join('/');
    const stat = lstatSync(path);
    if (!stat.isFile()) problems.push(`${rel}: not a regular file`);
    else if (!isBaselinePath(rel)) problems.push(`${rel}: not a baseline path`);
    else if (stat.size > MAX_BYTES) problems.push(`${rel}: larger than ${MAX_BYTES} bytes`);
    else if (!isPng(path)) problems.push(`${rel}: not a PNG`);
    else files.push(rel);
  }
  return { files: files.sort(), problems };
}

/** Copies the baselines into `to` after checking all of them; copies nothing on a problem. */
export function applyBaselines(from: string, to: string): string[] {
  const { files, problems } = checkBaselines(from);
  if (problems.length) throw new Error(`refusing the artifact:\n  ${problems.join('\n  ')}`);
  for (const rel of files) {
    const target = join(to, rel);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(from, rel), target);
  }
  return files;
}
