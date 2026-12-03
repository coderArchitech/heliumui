import { describe, expect, test } from 'vitest';

import {
  contrastFor,
  contrastSummary,
  filterTokens,
  hexIn,
  modesOf,
  valueIn,
  type TokensDocs,
} from './tokens.ts';
import { formatBytes, sizeFor } from './size.ts';

const docs: TokensDocs = {
  themes: ['light', 'dark'],
  densities: ['compact', 'comfortable'],
  tokens: [
    {
      path: 'color.text.default',
      name: '--ui-color-text-default',
      type: 'color',
      tier: 'theme',
      value: 'black',
      values: { light: 'black', dark: 'white' },
      hex: { light: '#000000', dark: '#ffffff' },
    },
    {
      path: 'color.textual',
      name: '--ui-color-textual',
      type: 'color',
      tier: 'primitive',
      value: 'red',
      hex: { default: '#ff0000' },
    },
    {
      path: 'space.inline.sm',
      name: '--ui-space-inline-sm',
      type: 'dimension',
      tier: 'density',
      value: '0.5rem',
      values: { compact: '0.25rem', comfortable: '0.5rem' },
    },
  ],
  contrast: [
    {
      theme: 'dark',
      kind: 'text',
      fg: 'color.text.default',
      bg: 'a',
      min: 4.5,
      ratio: 9,
      pass: true,
    },
    {
      theme: 'light',
      kind: 'text',
      fg: 'color.text.default',
      bg: 'b',
      min: 4.5,
      ratio: 12,
      pass: true,
    },
    {
      theme: 'light',
      kind: 'text',
      fg: 'color.text.default',
      bg: 'a',
      min: 4.5,
      ratio: 4,
      pass: false,
    },
  ],
};

describe('token helpers', () => {
  test('filterTokens matches whole path segments, tier and type', () => {
    expect(filterTokens(docs, { prefix: 'color.text' }).map((t) => t.path)).toEqual([
      'color.text.default',
    ]);
    expect(filterTokens(docs, { tier: 'density' })).toHaveLength(1);
    expect(filterTokens(docs, { type: 'color' })).toHaveLength(2);
  });

  test('modesOf picks theme or density columns', () => {
    expect(modesOf(docs, filterTokens(docs, { prefix: 'color.text' }))).toEqual(['light', 'dark']);
    expect(modesOf(docs, filterTokens(docs, { tier: 'density' }))).toEqual([
      'compact',
      'comfortable',
    ]);
    expect(modesOf(docs, filterTokens(docs, { prefix: 'color.textual' }))).toEqual([]);
  });

  test('values and hex per mode fall back to the token value', () => {
    const [text, primitive] = docs.tokens;
    expect(valueIn(text!, 'dark')).toBe('white');
    expect(valueIn(primitive!, 'dark')).toBe('red');
    expect(hexIn(primitive!, 'light')).toBe('#ff0000');
  });

  test('contrast results sort by theme and summarise the weakest pair', () => {
    expect(contrastFor(docs, 'color.text.default').map((c) => `${c.theme}/${c.bg}`)).toEqual([
      'light/a',
      'light/b',
      'dark/a',
    ]);
    const [light, dark] = contrastSummary(docs, 'color.text.default');
    expect(light).toMatchObject({ theme: 'light', pairs: 2, pass: false, worst: { ratio: 4 } });
    expect(dark).toMatchObject({ theme: 'dark', pairs: 1, pass: true });
  });
});

describe('size helpers', () => {
  const report = [
    { name: 'runtime (lit + core used by components)', size: 5000 },
    { name: 'ui-tabs + ui-tab (incremental, medium)', size: 3210, sizeLimit: 4000, passed: true },
  ];
  test('sizeFor finds the entry that measures a tag', () => {
    expect(sizeFor(report, 'ui-tab')?.size).toBe(3210);
    expect(sizeFor(report, 'ui-input')).toBeUndefined();
  });
  test('formatBytes uses 1000-based kB like size-limit', () => {
    expect(formatBytes(999)).toBe('999 B');
    expect(formatBytes(3210)).toBe('3.21 kB');
  });
});
