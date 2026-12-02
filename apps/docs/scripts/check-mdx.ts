/**
 * Usage: node scripts/check-mdx.ts   (from apps/docs; part of `pnpm lint`)
 * Fails when a component in @heliumui/ui's manifest has no docs page in docs/, or its page
 * lacks a required section or block (TDD §22).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

import type { ManifestLike } from '../blocks/lib/manifest.ts';
import { checkDocs } from './mdx-check.ts';

const docsDir = join(import.meta.dirname, '../docs');
const require = createRequire(import.meta.url);
const manifest = JSON.parse(
  readFileSync(require.resolve('@heliumui/ui/custom-elements.json'), 'utf8'),
) as ManifestLike;

const pages = new Map<string, string>();
for (const entry of readdirSync(docsDir, { withFileTypes: true })) {
  if (entry.isFile() && entry.name.endsWith('.mdx')) {
    pages.set(entry.name, readFileSync(join(docsDir, entry.name), 'utf8'));
  }
}

const problems = checkDocs(manifest, pages);
if (problems.length === 0) {
  console.log(`check-mdx: ${pages.size} top-level page(s), every component documented.`);
} else {
  for (const p of problems) console.error(`✖ docs/${p.file}: ${p.message}`);
  console.error(
    `\ncheck-mdx: ${problems.length} problem(s). Template: TDD §22 "Docs page template".`,
  );
  process.exitCode = 1;
}
