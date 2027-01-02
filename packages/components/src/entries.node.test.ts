// SSR safety (TDD §18, FR-SSR-3): every `@heliumui/ui` entry point imports in plain Node, with
// no `window` or `document`, so a server can import the components it renders. Kept apart from
// `ssr.node.test.ts`, which loads `@lit-labs/ssr`. Runs in the `node` Vitest project.
import { describe, expect, test } from 'vitest';
import pkg from '../package.json' with { type: 'json' };

type Target = string | { default?: string };
const exportsMap = pkg.exports as Record<string, Target>;

/** Source module for each JavaScript `exports` subpath (`./dist/tabs/define.js` → `./tabs/define.ts`). */
const entries = Object.entries(exportsMap)
  .map(([key, target]) => [key, typeof target === 'string' ? target : target.default] as const)
  .filter((e): e is readonly [string, string] => !!e[1] && e[1].endsWith('.js'))
  .flatMap(([key, file]) =>
    key.includes('*')
      ? ['ar', 'de', 'es', 'fr', 'he', 'it', 'ja', 'nl', 'pt', 'zh'].map((code) =>
          file.replaceAll('*', code),
        )
      : [file],
  )
  .map((file) => file.replace(/^\.\/dist\//, './').replace(/\.js$/, '.ts'));

describe('in plain Node', () => {
  test('there is no DOM', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  test('every component has a define entry and a class entry', () => {
    const defines = entries.filter((e) => e.endsWith('/define.ts'));
    expect(defines.length).toBeGreaterThan(50);
    expect(entries.length).toBeGreaterThan(defines.length * 2);
  });

  // A cold import transforms the whole module graph; allow for a busy machine.
  test.each(entries)(
    '%s imports without touching window or document',
    async (entry) => {
      const mod = (await import(/* @vite-ignore */ entry)) as Record<string, unknown>;
      expect(mod).toBeDefined();
      expect(typeof document).toBe('undefined');
    },
    30_000,
  );
});
