/**
 * Usage: node scripts/size-report.ts   (from apps/docs; runs before `storybook build`)
 * Writes size-report.json (size-limit --json for the workspace) for <SizeBadge>. A missing
 * report only hides the measured size, so a failure here warns and never fails the build;
 * the size budget itself is enforced by `pnpm size` in CI.
 */
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '../../..');
const out = join(import.meta.dirname, '../size-report.json');
const bin = join(root, 'node_modules/.bin/size-limit');

// size-limit exits 1 when an entry is over budget but still prints the JSON.
const run = spawnSync(bin, ['--json'], {
  cwd: root,
  encoding: 'utf8',
  shell: process.platform === 'win32',
});
try {
  const report = JSON.parse(run.stdout) as unknown[];
  writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`size-report: ${report.length} entries → apps/docs/size-report.json`);
} catch {
  console.warn(
    `size-report: skipped, size-limit gave no JSON (${run.stderr?.trim() || run.error?.message || `exit ${run.status}`}).`,
  );
}
