/** The public `@heliumui/*` packages under `packages/`, in publish order. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const SCOPE = '@heliumui/';

export interface PackageJson {
  name: string;
  version?: string;
  private?: boolean;
  main?: string;
  module?: string;
  types?: string;
  bin?: string | Record<string, string>;
  exports?: unknown;
  license?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  [field: string]: unknown;
}

export interface WorkspacePackage {
  dir: string;
  name: string;
  version: string;
  manifest: PackageJson;
}

export const DEP_FIELDS = [
  'dependencies',
  'peerDependencies',
  'optionalDependencies',
  'devDependencies',
] as const;

/** Internal runtime dependencies (not dev) of a manifest. */
function internalDeps(manifest: PackageJson): string[] {
  const names = new Set<string>();
  for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies'] as const) {
    for (const dep of Object.keys(manifest[field] ?? {})) {
      if (dep.startsWith(SCOPE)) names.add(dep);
    }
  }
  return [...names];
}

/**
 * Dependencies first, so a consumer never sees `@heliumui/ui@X` on the registry before the
 * `@heliumui/core@X` it needs. Ties keep alphabetical order.
 */
export function publishOrder<T extends { name: string; manifest: PackageJson }>(
  packages: T[],
): T[] {
  const byName = new Map(packages.map((p) => [p.name, p]));
  const sorted: T[] = [];
  const state = new Map<string, 'visiting' | 'done'>();
  const visit = (pkg: T, path: string[]) => {
    const seen = state.get(pkg.name);
    if (seen === 'done') return;
    if (seen === 'visiting')
      throw new Error(`dependency cycle: ${[...path, pkg.name].join(' -> ')}`);
    state.set(pkg.name, 'visiting');
    for (const dep of internalDeps(pkg.manifest).sort()) {
      const target = byName.get(dep);
      if (target) visit(target, [...path, pkg.name]);
    }
    state.set(pkg.name, 'done');
    sorted.push(pkg);
  };
  for (const pkg of [...packages].sort((a, b) => a.name.localeCompare(b.name))) visit(pkg, []);
  return sorted;
}

/** Every non-private `@heliumui/*` package in `<root>/packages`, dependencies first. */
export function publicPackages(root: string): WorkspacePackage[] {
  const packagesDir = join(root, 'packages');
  const found: WorkspacePackage[] = [];
  for (const entry of readdirSync(packagesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = join(packagesDir, entry.name);
    let manifest: PackageJson;
    try {
      manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as PackageJson;
    } catch {
      continue;
    }
    if (manifest.private || !manifest.name?.startsWith(SCOPE)) continue;
    found.push({ dir, name: manifest.name, version: manifest.version ?? '', manifest });
  }
  return publishOrder(found);
}

/** The one version of the fixed group; throws when packages disagree (TDD §24). */
export function fixedVersion(packages: WorkspacePackage[]): string {
  const versions = new Set(packages.map((p) => p.version));
  if (versions.size !== 1) {
    throw new Error(
      `the fixed group has more than one version: ${packages.map((p) => `${p.name}@${p.version}`).join(', ')}`,
    );
  }
  return [...versions][0]!;
}

/**
 * Sets `version` in every package.json (for PR snapshots). `workspace:` ranges are left alone:
 * `pnpm pack` turns them into this version.
 */
export function setVersions(packages: WorkspacePackage[], version: string): void {
  for (const pkg of packages) {
    const file = join(pkg.dir, 'package.json');
    const manifest = JSON.parse(readFileSync(file, 'utf8')) as PackageJson;
    manifest.version = version;
    writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
    pkg.version = version;
    pkg.manifest = manifest;
  }
}
