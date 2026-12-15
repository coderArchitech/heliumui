/** Read-only registry lookups through the npm CLI (honours `npm_config_registry`). */
import type { Exec } from './exec.ts';

/**
 * Whether `name@version` is already on the registry. `npm view` exits 0 with no output for a
 * version that does not exist of a package that does, and with E404 when the package does not
 * exist. Anything else (network, auth) throws: the caller must not guess.
 */
export function isPublished(name: string, version: string, exec: Exec): boolean {
  const result = exec('npm', ['view', `${name}@${version}`, 'version', '--json']);
  if (result.status === 0) {
    const out = result.stdout.trim();
    if (!out) return false;
    try {
      const parsed = JSON.parse(out) as string | string[];
      return Array.isArray(parsed) ? parsed.includes(version) : parsed === version;
    } catch {
      return out.includes(version);
    }
  }
  if (/E404|404 Not Found|is not in this registry/i.test(`${result.stderr}${result.stdout}`))
    return false;
  throw new Error(`npm view ${name}@${version} failed: ${result.stderr.trim() || result.stdout}`);
}
