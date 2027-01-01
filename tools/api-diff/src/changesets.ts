/**
 * Reads the bump the pending changesets request, so it can be compared with the bump the API
 * diff needs (TDD §24).
 *
 * @module
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { maxBump, type BumpOrNone } from './diff.ts';

const BUMPS = new Set(['major', 'minor', 'patch', 'none']);

/** Parses the YAML front matter of one changeset: `"pkg": major|minor|patch` lines. */
export function parseChangeset(source: string): Map<string, BumpOrNone> {
  const out = new Map<string, BumpOrNone>();
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source);
  if (!match) return out;
  for (const line of match[1]!.split(/\r?\n/)) {
    const colon = line.lastIndexOf(':');
    if (colon < 0) continue;
    const bump = line.slice(colon + 1).trim();
    let name = line.slice(0, colon).trim();
    const quote = name[0];
    if ((quote === '"' || quote === "'") && name.length > 1 && name.endsWith(quote)) {
      name = name.slice(1, -1);
    }
    if (!BUMPS.has(bump) || !name || /['":]/.test(name) || name !== name.trim()) continue;
    out.set(name, bump as BumpOrNone);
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
