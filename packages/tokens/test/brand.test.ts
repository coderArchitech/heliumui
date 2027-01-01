import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { parseColor } from '../src/color.ts';
import { adoptTheme, createBrandTheme } from '../src/brand.ts';
import { themeColours } from '../scripts/check-contrast.ts';
import { checkContrast, formatReport } from '../scripts/contrast.ts';
import { loadModel, readPairs, THEMES, type TokenModel } from '../scripts/resolve.ts';
import { aliasOf, cssValue } from '../scripts/values.ts';
import { SEEDS } from '../scripts/palette.ts';

let model: TokenModel;
before(async () => {
  model = await loadModel();
});

const seed = ({ c, h }: { c: number; h: number }) => `oklch(0.5 ${c} ${h})`;

/** Shipped theme colours with a brand's values laid over them, keyed by token path. */
function branded(values: ReturnType<typeof createBrandTheme>['values']) {
  const colours = themeColours(model);
  const pathOf = new Map(model.themes.light.map((t) => [t.name, t.path]));
  for (const theme of THEMES) {
    for (const [name, v] of Object.entries(values[theme]))
      colours[theme]![pathOf.get(name)!] = parseColor(v);
  }
  return colours;
}

describe('createBrandTheme', () => {
  it('reproduces the shipped themes from the default seeds (brand map matches src/semantic)', () => {
    const theme = createBrandTheme({
      id: 'default',
      primary: seed(SEEDS.brand),
      neutral: seed(SEEDS.neutral),
    });
    for (const t of THEMES) {
      for (const token of model.themes[t].filter((x) => x.type === 'color')) {
        const ref = aliasOf(token.original) ?? '';
        const expected = cssValue('color', token.original, token.value, false);
        const actual = theme.values[t][token.name];
        if (/^color\.(brand|neutral)\./.test(ref)) {
          assert.equal(
            actual,
            expected,
            `${t} ${token.path} (${ref}) is missing or differs in the brand map`,
          );
        } else if (actual !== undefined) {
          assert.equal(actual, expected, `${t} ${token.path}`);
        }
      }
    }
  });

  it('meets every contrast pair for brands across the hue wheel', () => {
    const pairs = readPairs();
    for (let h = 0; h < 360; h += 15) {
      for (const primary of [`oklch(0.6 0.3 ${h})`, `oklch(0.9 0.05 ${h})`]) {
        const theme = createBrandTheme({
          id: 'b',
          primary,
          neutral: `oklch(0.5 0.04 ${(h + 120) % 360})`,
        });
        const failed = checkContrast(branded(theme.values), pairs).filter((r) => !r.pass);
        assert.deepEqual(failed, [], `${primary}\n${formatReport(failed)}`);
      }
    }
  });

  it('accepts brand hex colours such as yellow and black', () => {
    for (const primary of ['#ffeb3b', '#000000', '#00ff00', '#e91e63']) {
      const failed = checkContrast(
        branded(createBrandTheme({ id: 'b', primary }).values),
        readPairs(),
      ).filter((r) => !r.pass);
      assert.deepEqual(failed, [], primary);
    }
  });

  it('picks white or near-black for the primary on-colour', () => {
    const { values } = createBrandTheme({ id: 'b', primary: '#3d66d0' });
    assert.equal(values.light['--ui-color-action-primary-fg'], 'oklch(1 0 0)');
    assert.equal(values.dark['--ui-color-action-primary-fg'], 'oklch(0.215 0.015 260)');
    assert.equal(values['high-contrast']['--ui-color-action-primary-fg'], 'oklch(1 0 0)');
  });

  it('only re-maps neutrals when a neutral is given', () => {
    const plain = createBrandTheme({ id: 'b', primary: '#3d66d0' });
    assert.equal(plain.values.light['--ui-color-surface-sunken'], undefined);
    const tinted = createBrandTheme({ id: 'b', primary: '#3d66d0', neutral: '#6b5b45' });
    assert.ok(tinted.values.light['--ui-color-surface-sunken']);
  });

  it('scopes the CSS to the brand id in the ui.brand layer, for every theme', () => {
    const { css } = createBrandTheme({
      id: 'acme',
      primary: '#3d66d0',
      radius: '0.25rem',
      fontFamily: "'Inter', sans-serif",
    });
    assert.match(css, /^@layer ui\.tokens, ui\.brand;\n@layer ui\.brand \{/);
    assert.match(
      css,
      /\[data-ui-brand='acme'\] \{ --ui-radius-control: 0\.25rem; --ui-font-family-sans: 'Inter', sans-serif; \}/,
    );
    assert.match(
      css,
      /\[data-ui-brand='acme'\]\[data-ui-theme='dark'\], \[data-ui-brand='acme'\] \[data-ui-theme='dark'\], :where\(\[data-ui-theme='dark'\]\) \[data-ui-brand='acme'\]/,
    );
    assert.match(css, /\[data-ui-theme='high-contrast'\]/);
    assert.match(
      css,
      /@media \(prefers-color-scheme: dark\) \{ \[data-ui-brand='acme'\]:not\(\[data-ui-theme\], \[data-ui-theme\] \*\)/,
    );
    assert.ok(!css.includes('undefined'));
  });

  it('rejects inputs that could inject CSS', () => {
    const base = { id: 'ok', primary: '#3d66d0' };
    assert.throws(() => createBrandTheme({ ...base, id: "x'] { } * { color: red" }), /invalid id/);
    assert.throws(() => createBrandTheme({ ...base, radius: '1px; color: red' }), /invalid radius/);
    assert.throws(
      () => createBrandTheme({ ...base, fontFamily: 'Inter; } body { x: y' }),
      /invalid fontFamily/,
    );
    assert.throws(() => createBrandTheme({ ...base, primary: 'red' }), /Unsupported colour/);
  });

  it('accepts the usual lengths and rejects malformed or very long ones quickly', () => {
    const base = { id: 'ok', primary: '#3d66d0' };
    for (const radius of ['0', '4px', '0.25rem', '.5em', '50%', '12.5px']) {
      assert.doesNotThrow(() => createBrandTheme({ ...base, radius }), radius);
    }
    for (const radius of ['1.px', '.px', 'px', '1.5.5px', '-1px']) {
      assert.throws(() => createBrandTheme({ ...base, radius }), /invalid radius/, radius);
    }
    const start = performance.now();
    assert.throws(
      () => createBrandTheme({ ...base, radius: '9'.repeat(50_000) }),
      /invalid radius/,
    );
    assert.ok(performance.now() - start < 200);
  });
});

describe('adoptTheme', () => {
  class FakeSheet {
    text = '';
    replaceSync(text: string) {
      this.text = text;
    }
  }
  const original = (globalThis as { CSSStyleSheet?: unknown }).CSSStyleSheet;
  before(() => {
    (globalThis as { CSSStyleSheet?: unknown }).CSSStyleSheet = FakeSheet;
  });
  after(() => {
    (globalThis as { CSSStyleSheet?: unknown }).CSSStyleSheet = original;
  });

  it('appends a constructed sheet to the target and removes it again', () => {
    const existing = new FakeSheet();
    const target = { adoptedStyleSheets: [existing] } as unknown as Document;
    const theme = createBrandTheme({ id: 'acme', primary: '#3d66d0' });
    const dispose = adoptTheme(theme, target);
    const sheets = target.adoptedStyleSheets as unknown as FakeSheet[];
    assert.equal(sheets.length, 2);
    assert.equal(sheets[0], existing);
    assert.equal(sheets[1]!.text, theme.css);
    dispose();
    assert.deepEqual(target.adoptedStyleSheets, [existing]);
  });

  it('accepts a CSS string', () => {
    const target = { adoptedStyleSheets: [] } as unknown as ShadowRoot;
    adoptTheme('@layer ui.brand {}', target);
    assert.equal((target.adoptedStyleSheets[0] as unknown as FakeSheet).text, '@layer ui.brand {}');
  });
});
