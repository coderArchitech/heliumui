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
 * With `--npm-dry-run` it also runs `npm publish <tarball> --dry-run` for each, which is what
 * `tools/release.ts` (R-01) will run for real, without `--dry-run`, under npm trusted publishing.
 *
 * Usage (after `pnpm build`):
 *   node scripts/pack-check.ts [--out <dir>] [--npm-dry-run] [--tag <dist-tag>] [--json]
 *
 * Exits 1 when a check fails. Tarballs stay in `--out` (default: a temp directory) so a later
 * step can publish exactly what was checked.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { gunzipSync } from 'node:zlib';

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

interface PackageJson {
  name: string;
  version?: string;
  private?: boolean;
  main?: string;
  module?: string;
  types?: string;
  bin?: string | Record<string, string>;
  exports?: unknown;
  [field: string]: unknown;
}

const DEP_FIELDS = [
  'dependencies',
  'peerDependencies',
  'optionalDependencies',
  'devDependencies',
] as const;
const FORBIDDEN = [
  /(^|\/)src\/.*\.test\.ts$/,
  /\.tsbuildinfo$/,
  /(^|\/)\.env/,
  /(^|\/)node_modules\//,
];

/** Reads a `.tgz` and returns its files (path without the `package/` prefix) and contents. */
function readTarball(file: string): Map<string, Buffer> {
  const tar = gunzipSync(readFileSync(file));
  const files = new Map<string, Buffer>();
  let longName: string | undefined;
  for (let offset = 0; offset + 512 <= tar.length;) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const field = (start: number, length: number) =>
      header
        .subarray(start, start + length)
        .toString('utf8')
        .replace(/\0.*$/s, '');
    const size = parseInt(field(124, 12).trim() || '0', 8);
    const type = field(156, 1);
    const prefix = field(345, 155);
    const body = tar.subarray(offset + 512, offset + 512 + size);
    let name = longName ?? (prefix ? `${prefix}/${field(0, 100)}` : field(0, 100));
    longName = undefined;
    if (type === 'L') longName = body.toString('utf8').replace(/\0.*$/s, '');
    else if (type === '0' || type === '') {
      name = name.replace(/^[^/]+\//, ''); // strip "package/"
      files.set(name, Buffer.from(body));
    }
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}

/** Every file path a package.json entry point names (conditions and subpaths flattened). */
function entryTargets(pkg: PackageJson): string[] {
  const targets: string[] = [];
  const walk = (value: unknown) => {
    if (typeof value === 'string') targets.push(value);
    else if (value && typeof value === 'object') Object.values(value).forEach(walk);
  };
  walk(pkg.exports);
  for (const field of ['main', 'module', 'types', 'typings'] as const) walk(pkg[field]);
  walk(pkg.bin);
  return targets.filter((t) => !t.includes('*')).map((t) => t.replace(/^\.\//, ''));
}

const packages = readdirSync(join(root, 'packages'))
  .map((dir) => join(root, 'packages', dir))
  .map((dir) => ({ dir, pkg: JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) }))
  .filter(({ pkg }) => !pkg.private && pkg.name.startsWith('@heliumui/'));
const version = packages[0]?.pkg.version;

interface Result {
  name: string;
  tarball: string;
  files: number;
  bytes: number;
  problems: string[];
  dryRun?: string;
}
const results: Result[] = [];

for (const { dir, pkg } of packages) {
  const before = new Set(readdirSync(out));
  execFileSync('pnpm', ['pack', '--pack-destination', out], { cwd: dir, stdio: 'pipe' });
  const tarball = readdirSync(out).find((f) => f.endsWith('.tgz') && !before.has(f));
  const problems: string[] = [];
  if (!tarball) {
    results.push({ name: pkg.name, tarball: '', files: 0, bytes: 0, problems: ['no tarball'] });
    continue;
  }
  const path = join(out, tarball);
  const files = readTarball(path);
  const manifest = JSON.parse(files.get('package.json')?.toString('utf8') ?? '{}') as PackageJson;

  if (manifest.name !== pkg.name) problems.push(`name is ${manifest.name}`);
  if (!manifest.version) problems.push('no version');
  if (manifest.private) problems.push('private: true');
  if (manifest.version !== version)
    problems.push(`version ${manifest.version}, the fixed group is at ${version}`);
  for (const field of DEP_FIELDS) {
    const deps = (manifest[field] ?? {}) as Record<string, string>;
    for (const [dep, range] of Object.entries(deps)) {
      if (/^(workspace|catalog|link|file):/.test(range))
        problems.push(`${field}.${dep} is still "${range}"`);
      if (field !== 'devDependencies' && dep.startsWith('@heliumui/') && range !== version)
        problems.push(`${field}.${dep} is "${range}", expected the fixed version ${version}`);
    }
  }
  for (const target of entryTargets(manifest)) {
    if (!files.has(target)) problems.push(`entry point missing: ${target}`);
  }
  if (![...files.keys()].some((f) => /^LICEN[CS]E/i.test(f))) problems.push('no LICENSE');
  for (const file of files.keys()) {
    if (FORBIDDEN.some((re) => re.test(file))) problems.push(`should not ship: ${file}`);
  }

  const result: Result = {
    name: pkg.name,
    tarball: path,
    files: files.size,
    bytes: readFileSync(path).length,
    problems,
  };
  if (args['npm-dry-run']) {
    try {
      const log = execFileSync(
        'npm',
        [
          'publish',
          path,
          '--dry-run',
          '--access',
          'public',
          '--tag',
          args.tag!,
          '--ignore-scripts',
        ],
        { stdio: 'pipe', encoding: 'utf8' },
      );
      result.dryRun = 'ok';
      void log;
    } catch (error) {
      const e = error as { stderr?: string; message: string };
      result.dryRun = 'failed';
      problems.push(`npm publish --dry-run: ${(e.stderr ?? e.message).trim().split('\n').at(-1)}`);
    }
  }
  results.push(result);
}

writeFileSync(join(out, 'pack-check.json'), JSON.stringify(results, null, 2));
if (args.json) {
  console.log(JSON.stringify(results, null, 2));
} else {
  console.log(`Packed ${results.length} packages at ${version} into ${out}\n`);
  for (const r of results) {
    const status = r.problems.length ? 'FAIL' : 'ok';
    const dry = r.dryRun ? `, npm dry run ${r.dryRun}` : '';
    console.log(
      `${status.padEnd(4)} ${r.name}: ${r.files} files, ${(r.bytes / 1024).toFixed(1)} KB${dry}`,
    );
    for (const p of r.problems) console.log(`     - ${p}`);
  }
}
process.exitCode = results.some((r) => r.problems.length) ? 1 : 0;
