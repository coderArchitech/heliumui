/**
 * Reading and checking npm tarballs (moved here from `scripts/pack-check.ts`, spike S5).
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

import { DEP_FIELDS, SCOPE, type PackageJson } from './workspace.ts';

/** Files that must never ship. */
const FORBIDDEN = [
  /(^|\/)src\/.*\.test\.ts$/,
  /\.tsbuildinfo$/,
  /(^|\/)\.env/,
  /(^|\/)node_modules\//,
];

/** Reads a `.tgz` and returns its files (path without the `package/` prefix) and contents. */
export function readTarball(file: string): Map<string, Buffer> {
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

/** The package.json inside a tarball. */
export function tarballManifest(files: Map<string, Buffer>): PackageJson {
  return JSON.parse(files.get('package.json')?.toString('utf8') ?? '{}') as PackageJson;
}

/** Every file path a package.json entry point names (conditions and subpaths flattened). */
export function entryTargets(pkg: PackageJson): string[] {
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

/**
 * Problems with a packed tarball: a `workspace:`/`catalog:` range left, a missing entry point
 * or LICENSE, files that must not ship, an internal dependency off the fixed version.
 */
export function checkTarball(
  files: Map<string, Buffer>,
  expected: { name: string; version: string },
): string[] {
  const problems: string[] = [];
  const manifest = tarballManifest(files);
  if (manifest.name !== expected.name) problems.push(`name is ${manifest.name}`);
  if (!manifest.version) problems.push('no version');
  if (manifest.private) problems.push('private: true');
  if (manifest.version !== expected.version)
    problems.push(`version ${manifest.version}, the fixed group is at ${expected.version}`);
  for (const field of DEP_FIELDS) {
    const deps = manifest[field] ?? {};
    for (const [dep, range] of Object.entries(deps)) {
      if (/^(workspace|catalog|link|file):/.test(range))
        problems.push(`${field}.${dep} is still "${range}"`);
      if (field !== 'devDependencies' && dep.startsWith(SCOPE) && range !== expected.version)
        problems.push(
          `${field}.${dep} is "${range}", expected the fixed version ${expected.version}`,
        );
    }
  }
  for (const target of entryTargets(manifest)) {
    if (!files.has(target)) problems.push(`entry point missing: ${target}`);
  }
  if (![...files.keys()].some((f) => /^LICEN[CS]E/i.test(f))) problems.push('no LICENSE');
  for (const file of files.keys()) {
    if (FORBIDDEN.some((re) => re.test(file))) problems.push(`should not ship: ${file}`);
  }
  return problems;
}
