/**
 * CI gate (TDD §16 step 4): validates every source icon, its metadata and its optimised
 * output, and writes nothing. Runs in the package `lint` task; the build runs the same checks.
 *
 *   node scripts/check.ts                     src/svg + src/metadata.json
 *   node scripts/check.ts <dir> [metadata]    another directory (used by the tests)
 */
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readSources, run } from './pipeline.ts';

export function check(dir: string, metadataFile: string): number {
  const result = run(readSources(dir, metadataFile));
  if (result.errors.length) {
    console.error(
      `Unsafe or invalid icons, ${result.errors.length} problem(s):\n${result.errors.map((e) => `  ${e}`).join('\n')}`,
    );
    return 1;
  }
  console.log(`${result.icons.length} icons are safe and valid.`);
  return 0;
}

if (import.meta.main) {
  const [dir, metadata] = process.argv.slice(2);
  const src = dir ? resolve(dir) : fileURLToPath(new URL('../src/svg/', import.meta.url));
  process.exitCode = check(
    src,
    metadata
      ? resolve(metadata)
      : dir
        ? join(src, 'metadata.json')
        : fileURLToPath(new URL('../src/metadata.json', import.meta.url)),
  );
}
