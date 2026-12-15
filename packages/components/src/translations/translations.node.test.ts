// Translation packs (TDD §17): every pack has every built-in key, the right shape for each key,
// and imports in plain Node (FR-SSR-3). TypeScript checks completeness at build time (each pack
// is typed `Translation`); this test checks the built objects too, so a pack cannot drift by a
// cast. Runs in the `node` Vitest project.
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { en, getTranslation, registerTranslation, type Translation } from '@heliumui/core/localize';
import { describe, expect, test } from 'vitest';

/** The packs shipped as `@heliumui/ui/translations/<code>.js`, with their direction. */
const PACKS = {
  ar: 'rtl',
  de: 'ltr',
  es: 'ltr',
  fr: 'ltr',
  he: 'rtl',
  it: 'ltr',
  ja: 'ltr',
  nl: 'ltr',
  pt: 'ltr',
  zh: 'ltr',
} as const;
const codes = Object.keys(PACKS) as (keyof typeof PACKS)[];

const load = async (code: string) =>
  ((await import(/* @vite-ignore */ `./${code}.ts`)) as { default: Translation }).default;

/** Sample arguments for function keys, by parameter count. */
const ARGS: Record<string, unknown[]> = {
  characterCount: [12, 200],
  fileTooLarge: ['2 MB'],
  goToPage: ['3'],
  itemRange: ['21', '30', '248'],
  selectRow: ['Ada Lovelace'],
  selectedCount: [3],
  sortedAscending: ['Name'],
  sortedDescending: ['Name'],
  filterColumn: ['Name'],
  rowCount: [248],
  columnResized: ['Name', 180],
  columnOptions: ['Name'],
  columnMoved: ['Name', 3],
};

const keys = Object.keys(en).sort();

describe('translation packs', () => {
  test('the list matches the modules in this directory', () => {
    const dir = fileURLToPath(new URL('.', import.meta.url));
    const files = readdirSync(dir)
      .filter((f) => /^[a-z]{2}(-[A-Za-z]+)?\.ts$/.test(f))
      .map((f) => f.replace(/\.ts$/, ''))
      .sort();
    expect(files).toEqual(codes);
  });

  test('every function key of English has sample arguments here', () => {
    const fns = keys.filter((k) => typeof en[k as keyof Translation] === 'function');
    expect(Object.keys(ARGS).sort()).toEqual(fns.sort());
  });

  test.each(codes)('%s has exactly the keys of English', async (code) => {
    const pack = await load(code);
    expect(Object.keys(pack).sort()).toEqual(keys);
    expect(pack.$code).toBe(code);
    expect(pack.$dir).toBe(PACKS[code]);
  });

  test.each(codes)('%s gives a translated, non-empty string for every key', async (code) => {
    const pack = await load(code);
    for (const key of keys) {
      if (key.startsWith('$')) continue;
      const value = pack[key as keyof Translation];
      const english = en[key as keyof Translation];
      expect(typeof value, key).toBe(typeof english);
      const text =
        typeof value === 'function'
          ? (value as (...a: unknown[]) => string)(...ARGS[key]!)
          : (value as string);
      expect(typeof text, key).toBe('string');
      expect(text.trim(), key).not.toBe('');
      // Arguments must appear in the text (a dropped placeholder loses information).
      for (const arg of ARGS[key] ?? []) expect(text, key).toContain(String(arg));
    }
  });

  test.each(codes)('%s counts use the count (0, 1 and many)', async (code) => {
    const pack = await load(code);
    for (const n of [0, 1, 2, 5, 21]) {
      expect(pack.selectedCount(n)).toMatch(/\d|אחד/);
      expect(pack.rowCount(n)).toMatch(/\d|אחת/);
    }
  });

  test('TypeScript rejects a pack with a missing key', () => {
    const incomplete: Omit<Translation, 'close'> = en;
    // @ts-expect-error `close` is missing (checked by `pnpm typecheck`).
    const pack: Translation = incomplete;
    expect(pack).toBe(en);
  });

  test('registers and is found by language and by region', async () => {
    const de = await load('de');
    const ar = await load('ar');
    registerTranslation(de, ar);
    expect(getTranslation('de').close).toBe('Schließen');
    expect(getTranslation('de-CH').close).toBe('Schließen');
    expect(getTranslation('ar-EG').$dir).toBe('rtl');
    expect(getTranslation('xx').close).toBe('Close');
  });
});
