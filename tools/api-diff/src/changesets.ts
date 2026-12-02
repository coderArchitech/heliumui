/**
 * Reads the bump the pending changesets request, so it can be compared with the bump the API
 * diff needs (TDD §24).
 *
 * @module
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { maxBump, type BumpOrNone } from './diff.ts';

/** Parses the YAML front matter of one changeset: `"pkg": major|minor|patch` lines. */
export function parseChangeset(source: string): Map<string, BumpOrNone> {
  const out = new Map<string, BumpOrNone>();
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source);
  if (!match) return out;
  for (const line of match[1]!.split(/\r?\n/)) {
    const entry = /^\s*(['"]?)([^'":]+)\1\s*:\s*(major|minor|patch|none)\s*$/.exec(line);
    if (entry) out.set(entry[2]!, entry[3] as BumpOrNone);
  }
  return out;
}

/** `@heliumui/*` style match: `*` matches any run of characters except `/`. */
export function matchesPackage(name: string, pattern: string): boolean {
  const re = new RegExp(
    `^${pattern
      .split('*')
      .map((p) => p.replace(/[.+?^${}()|[\]\\/]/g, '\\$&'))
      .join('[^/]*')}$`,
  );
  return re.test(name);
}

/**
 * The highest bump any pending changeset requests for a package matching `pattern`. All
 * `@heliumui/*` packages are one Changesets "fixed" group, so any of them bumps them all.
 */
export async function requestedBump(dir: string, pattern: string): Promise<BumpOrNone> {
  let files: string[];
  try {
    files = await readdir(dir);
  } catch {
    return 'none';
  }
  let bump: BumpOrNone = 'none';
  for (const file of files) {
    if (!file.endsWith('.md') || file.toLowerCase() === 'readme.md') continue;
    for (const [name, b] of parseChangeset(await readFile(join(dir, file), 'utf8'))) {
      if (matchesPackage(name, pattern)) bump = maxBump(bump, b);
    }
  }
  return bump;
}
