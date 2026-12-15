/**
 * Subresource Integrity for the CDN build (TDD §24 step 5, FR-PKG-6). The CDN build already
 * writes `cdn/sri.json`; the release recomputes it from the files on disk right before packing,
 * so the published hashes always match the published files.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export const SRI_FILE = 'sri.json';

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(path));
    else if (entry.isFile()) files.push(path);
  }
  return files;
}

/** `sha384-<base64>` of every `.js` file under `dir`, keyed by its POSIX path, sorted. */
export function computeSri(dir: string): Record<string, string> {
  const hashes: Record<string, string> = {};
  const files = walk(dir)
    .filter((f) => f.endsWith('.js'))
    .map((f) => relative(dir, f).split(sep).join('/'))
    .sort();
  for (const file of files) {
    const digest = createHash('sha384')
      .update(readFileSync(join(dir, file)))
      .digest('base64');
    hashes[file] = `sha384-${digest}`;
  }
  return hashes;
}

export interface SriSync {
  /** Entries that were missing, stale or no longer exist in the old `sri.json`. */
  changed: string[];
  hashes: Record<string, string>;
}

/** Recomputes `<dir>/sri.json`; returns what differed from the file the build wrote. */
export function syncSri(dir: string): SriSync {
  const file = join(dir, SRI_FILE);
  const hashes = computeSri(dir);
  // Read without a separate existence check (no check-then-use race): a missing or unreadable
  // file counts as empty.
  let old: Record<string, string> = {};
  try {
    old = JSON.parse(readFileSync(file, 'utf8')) as Record<string, string>;
  } catch {
    old = {};
  }
  const keys = new Set([...Object.keys(old), ...Object.keys(hashes)]);
  const changed = [...keys].filter((k) => old[k] !== hashes[k]).sort();
  writeFileSync(file, `${JSON.stringify(hashes, null, 2)}\n`);
  return { changed, hashes };
}
