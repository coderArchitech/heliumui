/**
 * Usage: node scripts/write-compliance.ts [--check]   (from apps/docs; `--check` is part of
 * `pnpm lint`)
 * Writes the generated compliance documents (TDD §28): `docs/accessibility/acr-components.md`
 * (evidence per component for the ACR draft) and `docs/figma/parity.md` (Figma parity
 * checklist), from @heliumui/ui's manifest and component sources. `--check` fails when either
 * file is out of date.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';

import { format, resolveConfig } from 'prettier';

import { elementsOf, type ManifestLike } from '../blocks/lib/manifest.ts';
import { renderAcrComponents, renderParity, type Evidence } from './compliance.ts';

const repo = join(import.meta.dirname, '../../..');
const require = createRequire(import.meta.url);
const manifestPath = require.resolve('@heliumui/ui/custom-elements.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as ManifestLike;
const src = join(dirname(manifestPath), 'src');

const read = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8') : '');

/** The text of every `*.styles.js` module a file imports, following imports between them. */
function stylesOf(file: string, seen = new Set<string>()): string {
  let out = '';
  for (const [, spec] of read(file).matchAll(/from '(\.\.?\/[^']*\.styles\.js)'/g)) {
    const path = join(dirname(file), spec!.replace(/\.js$/, '.ts'));
    if (seen.has(path)) continue;
    seen.add(path);
    out += read(path) + '\n' + stylesOf(path, seen);
  }
  return out;
}

const evidence = new Map<string, Evidence>();
for (const { tag, dir, module, element } of elementsOf(manifest)) {
  const folder = join(src, dir);
  const files = readdirSync(folder);
  const tests = files
    .filter((f) => f.endsWith('.test.ts') && !f.endsWith('.node.test.ts'))
    .map((f) => read(join(folder, f)))
    .join('\n');
  const stories = files
    .filter((f) => f.endsWith('.stories.ts'))
    .map((f) => read(join(folder, f)))
    .join('\n');
  const styles = stylesOf(join(dirname(manifestPath), module));
  const map = element.keyboardMap?.name;
  evidence.set(tag, {
    tests: tests.length > 0,
    keyboardTests: Boolean(map && tests.includes(map)),
    // Rendered in markup, or looked up after a helper renders it (`toast()` adds the region).
    stories: stories.includes(`<${tag}`) || stories.includes(`'${tag}'`),
    styled: styles.length > 0,
    // `focusRing()` from @heliumui/core/styles emits a `:focus-visible` rule and its own
    // forced-colors block.
    forcedColors: /forced-colors|focusRing\(/.test(styles),
    focusVisible: /:focus-visible|focusRing\(/.test(styles),
  });
}

const outputs: [string, string][] = [
  [
    'docs/accessibility/acr-components.md',
    renderAcrComponents(manifest, (tag) => evidence.get(tag)!),
  ],
  ['docs/figma/parity.md', renderParity(manifest)],
];

const check = process.argv.includes('--check');
let stale = 0;
for (const [file, markdown] of outputs) {
  const path = join(repo, file);
  const formatted = await format(markdown, {
    ...(await resolveConfig(path)),
    filepath: path,
  });
  if (check) {
    if (read(path) !== formatted) {
      console.error(`✖ ${file} is out of date. Run: pnpm --filter docs compliance`);
      stale++;
    }
  } else {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, formatted);
    console.log(`compliance: wrote ${relative(repo, path)}`);
  }
}
if (check && stale === 0)
  console.log(`compliance: ${outputs.length} generated document(s) current.`);
if (stale) process.exitCode = 1;
