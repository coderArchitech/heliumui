// The built package (TDD §16 step 3) matches the sources: one module per icon whose default
// export is the optimised SVG, the named-export index, dist/svg/<name>.svg and icons.json.
// Runs after `build` (turbo `test` depends on it).
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { toExportName, type IconEntry } from '../scripts/pipeline.ts';
import { validateSvg } from '../scripts/validate.ts';

const root = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const names = readdirSync(root('src/svg'))
  .filter((f) => f.endsWith('.svg'))
  .map((f) => basename(f, '.svg'))
  .sort();
const readManifest = () =>
  JSON.parse(readFileSync(root('dist/icons.json'), 'utf8')) as {
    categories: string[];
    icons: IconEntry[];
  };

describe('dist/', { skip: !existsSync(root('dist/index.js')) && 'run the build first' }, () => {
  it('has one module, typing and SVG file per source icon', () => {
    for (const name of names) {
      assert.ok(existsSync(root(`dist/${name}.js`)), `${name}.js`);
      assert.ok(existsSync(root(`dist/${name}.d.ts`)), `${name}.d.ts`);
      assert.ok(existsSync(root(`dist/svg/${name}.svg`)), `svg/${name}.svg`);
    }
    assert.equal(readdirSync(root('dist/svg')).length, names.length);
  });

  it('exports the same safe SVG from the module, the index and the file', async () => {
    const index = (await import(root('dist/index.js'))) as Record<string, string>;
    assert.deepEqual(Object.keys(index).sort(), names.map(toExportName).sort());
    for (const name of names) {
      const { default: svg } = (await import(root(`dist/${name}.js`))) as { default: string };
      assert.equal(index[toExportName(name)], svg);
      assert.equal(readFileSync(root(`dist/svg/${name}.svg`), 'utf8'), `${svg}\n`);
      assert.deepEqual(validateSvg(svg, 'output'), [], name);
    }
  });

  it('lists every icon in icons.json with its paths, flip flag and size', () => {
    const manifest = readManifest();
    const metadata = JSON.parse(readFileSync(root('src/metadata.json'), 'utf8')) as Record<
      string,
      { flip?: boolean }
    >;
    assert.deepEqual(
      manifest.icons.map((i) => i.name),
      names,
    );
    for (const icon of manifest.icons) {
      const svg = readFileSync(root(`dist/svg/${icon.name}.svg`), 'utf8').trimEnd();
      assert.equal(icon.export, toExportName(icon.name));
      assert.equal(icon.module, `@heliumui/icons/${icon.name}`);
      assert.equal(icon.svg, `@heliumui/icons/svg/${icon.name}.svg`);
      assert.equal(icon.bytes, Buffer.byteLength(svg));
      assert.equal(icon.flip, metadata[icon.name]!.flip ?? false);
      assert.equal(svg.includes('data-flip'), icon.flip, icon.name);
      assert.ok(manifest.categories.includes(icon.category));
    }
  });
});
