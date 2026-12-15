/**
 * Pack verification for publishing (TDD §24, spike S5 / P0-09): packs every public
 * `@heliumui/*` package with `pnpm pack` (which turns `workspace:` and `catalog:` ranges into
 * real versions, and honours `publishConfig.directory`), then checks each tarball:
 *
 * - no `workspace:`, `catalog:` or `link:` range is left in any dependency field;
 * - every file `exports`, `main`, `module`, `types` and `bin` point at is in the tarball;
 * - `LICENSE` is included, `version` is set and `private` is not;
 * - nothing that should never ship is in it (`src/` tests, `.tsbuildinfo`, `.env`, `node_modules`);
 * - internal dependencies point at the version being published (one fixed version, §24).
 *
 * The packing and checks live in `tools/release` (R-01), which runs them before every publish;
 * this script is the stand-alone check. With `--npm-dry-run` it also runs
 * `npm publish <tarball> --dry-run` for each (same as `tools/release publish --dry-run`).
 *
 * Usage (after `pnpm build`):
 *   node scripts/pack-check.ts [--out <dir>] [--npm-dry-run] [--tag <dist-tag>] [--json]
 *
 * Exits 1 when a check fails. Tarballs stay in `--out` (default: a temp directory) so a later
 * step can publish exactly what was checked.
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { exec } from '../tools/release/src/exec.ts';
import { formatPackResults, packAll } from '../tools/release/src/pack.ts';
import { publishArgs } from '../tools/release/src/publish.ts';
import { fixedVersion, publicPackages } from '../tools/release/src/workspace.ts';

const root = resolve(import.meta.dirname, '..');
const { values: args } = parseArgs({
  options: {
    out: { type: 'string' },
    'npm-dry-run': { type: 'boolean', default: false },
    tag: { type: 'string', default: 'latest' },
    json: { type: 'boolean', default: false },
  },
});
const out = resolve(args.out ?? mkdtempSync(join(tmpdir(), 'heliumui-pack-')));
mkdirSync(out, { recursive: true });

const packages = publicPackages(root);
const version = fixedVersion(packages);
const results = packAll(packages, out, exec).map((r) => ({
  ...r,
  dryRun: undefined as string | undefined,
}));

if (args['npm-dry-run']) {
  for (const r of results) {
    if (!r.tarball) continue;
    const run = exec('npm', publishArgs(r, { tag: args.tag!, mode: 'dry-run' }));
    r.dryRun = run.status === 0 ? 'ok' : 'failed';
    if (run.status !== 0) {
      r.problems.push(`npm publish --dry-run: ${run.stderr.trim().split('\n').at(-1)}`);
    }
  }
}

const report = results.map((r) => ({ ...r, manifest: undefined }));
writeFileSync(join(out, 'pack-check.json'), JSON.stringify(report, null, 2));
if (args.json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`Packed ${results.length} packages at ${version} into ${out}\n`);
  process.stdout.write(formatPackResults(results));
  if (args['npm-dry-run']) {
    console.log(
      `\nnpm publish --dry-run: ${results.filter((r) => r.dryRun === 'ok').length}/${results.length} ok`,
    );
  }
}
process.exitCode = results.some((r) => r.problems.length) ? 1 : 0;
