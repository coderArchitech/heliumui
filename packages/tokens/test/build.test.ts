/**
 * Checks the built files in dist/ (the `test` task depends on `build` in turbo.json).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const dist = new URL('../dist/', import.meta.url);
const read = (file: string) => {
  const url = new URL(file, dist);
  assert.ok(existsSync(url), `dist/${file} is missing: run the build first`);
  return readFileSync(url, 'utf8');
};

const defined = (css: string) => new Set([...css.matchAll(/(--ui-[\w-]+):/g)].map((m) => m[1]));
const used = (css: string) => new Set([...css.matchAll(/var\((--ui-[\w-]+)\)/g)].map((m) => m[1]));

describe('theme CSS', () => {
  const all = read('all.css');

  it('wraps everything in @layer ui.tokens and fixes the layer order first', () => {
    for (const file of ['all.css', 'light.css', 'dark.css', 'high-contrast.css']) {
      const css = read(file);
      assert.match(css, /^\/\*.*\*\/\n@layer ui\.tokens, ui\.brand;\n@layer ui\.tokens \{\n/);
      assert.ok(css.trimEnd().endsWith('}'));
    }
  });

  it('scopes themes by data-ui-theme, light on :root, dark automatically', () => {
    assert.match(all, /:root,\n {2}\[data-ui-theme='light'\] \{\n {4}color-scheme: light;/);
    assert.match(all, /\[data-ui-theme='dark'\] \{\n {4}color-scheme: dark;/);
    assert.match(all, /\[data-ui-theme='high-contrast'\] \{\n {4}color-scheme: light;/);
    assert.match(
      all,
      /@media \(prefers-color-scheme: dark\) \{\n {4}:root:not\(\[data-ui-theme\]\) \{\n {6}color-scheme: dark;/,
    );
  });

  it('scopes density by data-ui-density with comfortable as the default', () => {
    assert.match(all, /:root,\n {2}\[data-ui-density='comfortable'\] \{\n {4}--ui-space-inline-sm/);
    assert.match(all, /\[data-ui-density='compact'\] \{[^}]*--ui-control-height-md: 1\.75rem;/);
    assert.match(all, /\[data-ui-density='spacious'\] \{/);
  });

  it('drops every motion duration to 0ms under prefers-reduced-motion', () => {
    const block =
      /@media \(prefers-reduced-motion: reduce\) \{\s*:root \{([^}]*)\}/.exec(all)?.[1] ?? '';
    const durations = [...all.matchAll(/(--ui-motion-duration-[\w-]+): \d/g)].map((m) => m[1]);
    assert.ok(durations.length >= 3);
    for (const name of durations)
      assert.ok(block.includes(`${name}: 0ms;`), `${name} is not reset`);
  });

  it('defines the --ui-tokens-loaded sentinel and the names the TDD uses', () => {
    const names = defined(all);
    for (const name of [
      '--ui-tokens-loaded',
      '--ui-color-action-primary-bg',
      '--ui-color-action-primary-bg-hover',
      '--ui-color-action-primary-fg',
      '--ui-color-focus-ring',
      '--ui-control-height-md',
      '--ui-control-height-sm',
      '--ui-space-1',
      '--ui-space-2',
      '--ui-space-inline-md',
      '--ui-border-width',
      '--ui-radius-control',
      '--ui-font-label-md',
      '--ui-motion-duration-fast',
      '--ui-motion-duration-base',
      '--ui-motion-ease-standard',
      '--ui-opacity-disabled',
      '--ui-focus-ring-width',
      '--ui-focus-ring-offset',
    ]) {
      assert.ok(names.has(name), `${name} is not defined`);
    }
  });

  it('never references an undefined custom property', () => {
    for (const file of ['all.css', 'light.css', 'dark.css', 'high-contrast.css']) {
      const css = read(file);
      const names = defined(css);
      for (const name of used(css))
        assert.ok(names.has(name), `${file} uses ${name} but never defines it`);
    }
  });

  it('single-theme files carry only their own theme', () => {
    const light = read('light.css');
    assert.match(light, /:root,\n {2}\[data-ui-theme='light'\]/);
    assert.ok(!light.includes("data-ui-theme='dark'"));
    assert.match(
      read('dark.css'),
      /:root,\n {2}\[data-ui-theme='dark'\] \{\n {4}color-scheme: dark;/,
    );
  });
});

describe('tokens.js', () => {
  it('exports named constants with names, var() references and per-mode values', async () => {
    const tokens = await import(new URL('tokens.js', dist).href);
    assert.deepEqual(tokens.themes, ['light', 'dark', 'high-contrast']);
    assert.deepEqual(tokens.densities, ['compact', 'comfortable', 'spacious']);
    assert.equal(tokens.controlHeightMd.name, '--ui-control-height-md');
    assert.equal(tokens.controlHeightMd.var, 'var(--ui-control-height-md)');
    assert.deepEqual(tokens.controlHeightMd.values, {
      compact: '1.75rem',
      comfortable: '2.25rem',
      spacious: '2.75rem',
    });
    assert.equal(tokens.colorActionPrimaryBg.values.dark, tokens.colorBrand400.value);
    assert.equal(tokens.space2.value, '0.5rem');
  });

  it('keeps every control and row at least 24 px tall in every density (WCAG 2.5.8)', async () => {
    const tokens = await import(new URL('tokens.js', dist).href);
    for (const name of ['controlHeightSm', 'controlHeightMd', 'controlHeightLg', 'rowHeight']) {
      for (const v of Object.values(tokens[name].values as Record<string, string>)) {
        assert.ok(parseFloat(v) * 16 >= 24, `${name} = ${v}`);
      }
    }
  });

  it('ships matching declarations', () => {
    const dts = read('tokens.d.ts');
    assert.match(
      dts,
      /export declare const controlHeightMd: \{ readonly name: '--ui-control-height-md';/,
    );
    assert.match(dts, /export type Theme = \(typeof themes\)\[number\];/);
  });
});

describe('brand.js', () => {
  it('imports on the server without touching the DOM', async () => {
    const brand = await import(new URL('brand.js', dist).href);
    assert.equal(typeof brand.createBrandTheme, 'function');
    assert.equal(typeof brand.adoptTheme, 'function');
    assert.match(brand.createBrandTheme({ id: 'x', primary: '#3d66d0' }).css, /data-ui-brand='x'/);
  });
});

describe('tailwind.css', () => {
  it('is a Tailwind v4 @theme inline block pointing at defined --ui-* tokens', () => {
    const tw = read('tailwind.css');
    const names = defined(read('all.css'));
    assert.match(tw, /@theme inline \{/);
    assert.match(tw, /--color-action-primary-bg: var\(--ui-color-action-primary-bg\);/);
    assert.match(tw, /--spacing-control-md: var\(--ui-control-height-md\);/);
    for (const name of used(tw)) assert.ok(names.has(name), `tailwind.css uses ${name}`);
  });
});

describe('figma-variables.json', () => {
  it('has primitive, semantic, theme and density collections whose aliases resolve', () => {
    const { collections } = JSON.parse(read('figma-variables.json')) as {
      collections: {
        name: string;
        modes: string[];
        variables: { name: string; valuesByMode: Record<string, unknown> }[];
      }[];
    };
    assert.deepEqual(
      collections.map((c) => c.name),
      ['Primitives', 'Semantic', 'Theme', 'Density'],
    );
    assert.deepEqual(collections[2]!.modes, ['Light', 'Dark', 'High contrast']);
    const byCollection = new Map(
      collections.map((c) => [c.name, new Set(c.variables.map((v) => v.name))]),
    );
    for (const c of collections) {
      for (const v of c.variables) {
        assert.deepEqual(Object.keys(v.valuesByMode), c.modes, `${c.name}/${v.name} modes`);
        for (const value of Object.values(v.valuesByMode) as {
          type?: string;
          collection: string;
          name: string;
        }[]) {
          if (value?.type === 'VARIABLE_ALIAS') {
            assert.ok(
              byCollection.get(value.collection)?.has(value.name),
              `${v.name} → ${value.collection}/${value.name}`,
            );
          }
        }
      }
    }
  });
});

describe('tokens.docs.json', () => {
  it('lists every token with its tier and the contrast result of every pair', () => {
    const docs = JSON.parse(read('tokens.docs.json')) as {
      tokens: { name: string; tier: string; hex?: Record<string, string> }[];
      contrast: { pass: boolean }[];
    };
    assert.ok(docs.tokens.length > 150);
    assert.ok(
      docs.tokens.every((t) => ['primitive', 'semantic', 'theme', 'density'].includes(t.tier)),
    );
    assert.ok(
      docs.tokens.find((t) => t.name === '--ui-color-surface-default')?.hex?.dark?.startsWith('#'),
    );
    assert.ok(docs.contrast.length > 0 && docs.contrast.every((r) => r.pass));
  });
});
