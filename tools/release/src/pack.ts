/** `pnpm pack` every public package and check the tarballs (TDD §24 step 1). */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';

import type { Exec } from './exec.ts';
import { checkTarball, readTarball, tarballManifest } from './tarball.ts';
import type { PackageJson, WorkspacePackage } from './workspace.ts';

export interface PackResult {
  name: string;
  version: string;
  /** Absolute path of the `.tgz`, empty when packing failed. */
  tarball: string;
  files: number;
  bytes: number;
  problems: string[];
  /** The package.json inside the tarball. */
  manifest?: PackageJson;
}

export function packPackage(pkg: WorkspacePackage, out: string, exec: Exec): PackResult {
  const before = new Set(readdirSync(out));
  const run = exec('pnpm', ['pack', '--pack-destination', out], { cwd: pkg.dir });
  // pnpm prints the tarball path last; a leftover with the same name (a re-run into the same
  // directory) is overwritten, so it is not "new" in the listing.
  const printed = basename(run.stdout.trim().split('\n').at(-1) ?? '');
  const tarball =
    printed.endsWith('.tgz') && existsSync(join(out, printed))
      ? printed
      : readdirSync(out).find((f) => f.endsWith('.tgz') && !before.has(f));
  if (run.status !== 0 || !tarball) {
    const reason = run.status !== 0 ? `pnpm pack failed: ${run.stderr.trim()}` : 'no tarball';
    return {
      name: pkg.name,
      version: pkg.version,
      tarball: '',
      files: 0,
      bytes: 0,
      problems: [reason],
    };
  }
  const path = join(out, tarball);
  const files = readTarball(path);
  return {
    name: pkg.name,
    version: pkg.version,
    tarball: path,
    files: files.size,
    bytes: readFileSync(path).length,
    problems: checkTarball(files, { name: pkg.name, version: pkg.version }),
    manifest: tarballManifest(files),
  };
}

export function packAll(packages: WorkspacePackage[], out: string, exec: Exec): PackResult[] {
  return packages.map((pkg) => packPackage(pkg, out, exec));
}

/** One line per package, then its problems. */
export function formatPackResults(results: PackResult[]): string {
  const lines: string[] = [];
  for (const r of results) {
    const status = r.problems.length ? 'FAIL' : 'ok';
    lines.push(
      `${status.padEnd(4)} ${r.name}@${r.version}: ${r.files} files, ${(r.bytes / 1024).toFixed(1)} KB`,
    );
    for (const p of r.problems) lines.push(`     - ${p}`);
  }
  return `${lines.join('\n')}\n`;
}
