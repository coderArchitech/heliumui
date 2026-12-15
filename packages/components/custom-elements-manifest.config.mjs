// Custom Elements Manifest analyzer config for @heliumui/ui (TDD §14), read by `pnpm codegen`
// (packages/codegen). The analyzer fields have the shape `cem analyze` expects; `codegen` holds
// the generator options. Output plugins (JSX, VS Code, JetBrains) run as generators after the
// completeness check rather than as analyzer plugins; see docs/contributing/codegen.md.
import { heliumuiTagsPlugin, typeParserPlugin } from 'codegen';

export default {
  globs: ['src/**/*.ts'],
  exclude: [
    'src/**/*.test.ts',
    'src/**/*.stories.ts',
    'src/**/*.styles.ts',
    'src/autoload.ts',
    'src/autoloader.ts',
    // Internal grid state model (TDD §19); its public API ships with ui-data-grid.
    'src/data-grid/model/**',
    // Translation packs (TDD §17): data modules, no elements.
    'src/translations/**',
  ],
  litelement: true,
  outdir: '.',
  plugins: [
    typeParserPlugin(), // expands type aliases into readable unions (`parsedType`)
    heliumuiTagsPlugin(), // @status, @since, @size, @model, @reserve, keyboard maps, define()
  ],
  codegen: {
    tagPrefix: 'ui-',
    sizeLimit: {
      file: '.size-limit.json',
      // PRD size budgets; runtime split per ADR-013 (base runtime, shared controllers, total).
      tiers: { simple: '1.5 kB', medium: '4 kB', complex: '8 kB', grid: '20 kB' },
      runtime: '7 kB',
      controller: '1.5 kB',
      // Dialogs and popovers, dismissal, the Escape stack and focus return; the measurement
      // includes the lazily loaded position-fallback chunk.
      controllers: { '@heliumui/core/overlay': '2 kB' },
      shared: '13 kB',
      all: '45 kB',
      extra: [
        // CSS is measured as a file (brotli), not bundled.
        {
          name: 'tokens: light theme',
          path: 'packages/tokens/dist/light.css',
          limit: '6 kB',
          rolldown: false,
        },
      ],
    },
  },
};
