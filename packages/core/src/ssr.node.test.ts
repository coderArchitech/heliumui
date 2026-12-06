// SSR safety (TDD §7 "Rules for core code", §18, FR-SSR-3): every core entry point imports in
// plain Node with no `window` or `document`, and registration is a no-op without a
// `customElements` registry. Runs in the `node` Vitest project.
import { afterEach, describe, expect, test, vi } from 'vitest';
import pkg from '../package.json' with { type: 'json' };

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Source module for each `exports` subpath (`./overlay` → `./overlay.ts`). */
const entries = Object.keys(pkg.exports)
  .filter((key) => key !== './package.json')
  .map((key) => {
    if (key === '.') return './index.js';
    if (key === './env') return './env.prod.js';
    return `${key}.js`;
  });

describe('in Node without a DOM', () => {
  test('has no DOM globals', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  // A cold import transforms the whole module graph; allow for a busy machine (coverage runs
  // instrument it while three browsers run).
  test.each(entries)(
    '%s imports without touching window or document',
    async (entry) => {
      const mod = (await import(/* @vite-ignore */ entry)) as Record<string, unknown>;
      expect(Object.keys(mod).length).toBeGreaterThan(0);
    },
    30_000,
  );

  test('covers every exports subpath', () => {
    expect(entries).toEqual(
      expect.arrayContaining([
        './index.js',
        './announce.js',
        './define.js',
        './form-associated.js',
        './has-slot.js',
        './icons.js',
        './localize.js',
        './overlay.js',
        './position-fallback.js',
        './presence.js',
        './resize.js',
        './roving-tabindex.js',
        './styles.js',
        './typeahead.js',
        './env.prod.js',
      ]),
    );
  });

  test('root entry exports the runtime', async () => {
    const core = await import('./index.js');
    expect(typeof core.UiElement).toBe('function');
    expect(typeof core.FormAssociated).toBe('function');
    expect(typeof core.OverlayController).toBe('function');
  });

  test('announce() does nothing without a document', async () => {
    const { announce } = await import('./announce.js');
    await expect(announce('Saved')).resolves.toBeUndefined();
  });

  test('pure helpers work on the server', async () => {
    const { pseudoLocalize, getTranslation } = await import('./localize.js');
    const { computePosition } = await import('./position-fallback.js');
    const { check } = await import('./icons.js');
    const { focusRing } = await import('./styles.js');
    expect(pseudoLocalize('Close')).toBe('[Ĉĺöşé ··]');
    expect(getTranslation('en').close).toBe('Close');
    expect(computePosition({ top: 0, left: 10, right: 20, bottom: 10 }, 5, 5, 100, 100)).toEqual({
      x: 10,
      y: 14,
    });
    expect(check().strings.join('')).toContain('<svg');
    expect(focusRing('a').cssText).toContain('a:focus-visible');
  });

  test('a mixin class can be created on the server', async () => {
    const { FormAssociated } = await import('./form-associated.js');
    const { UiElement } = await import('./ui-element.js');
    expect(typeof FormAssociated(UiElement)).toBe('function');
  });

  test('define() and defineWithPrefix() do nothing without a customElements registry', async () => {
    vi.stubGlobal('customElements', undefined);
    const { define, defineWithPrefix } = await import('./define.js');
    class Ctor {}
    expect(() => define('ui-ssr', Ctor as unknown as CustomElementConstructor)).not.toThrow();
    expect(() =>
      defineWithPrefix('acme', { ssr: Ctor as unknown as CustomElementConstructor }),
    ).not.toThrow();
  });
});
