// Root Vitest 4 config (TDD §21): one config, three projects.
//   pnpm vitest --project=node
//   pnpm vitest --project=browser                       # Chromium, Firefox and WebKit
//   pnpm vitest --project=browser --browser=chromium <path>   # fast loop
// Packages run their slice from their own directory: `vitest run --root ../.. <path>`.
import { fileURLToPath } from 'node:url';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import corePkg from './packages/core/package.json' with { type: 'json' };

type Engine = 'chromium' | 'firefox' | 'webkit';

const browser = (engines: Engine[]) => ({
  enabled: true,
  headless: true,
  provider: playwright(),
  instances: engines.map((engine) => ({ browser: engine })),
});

const fromRoot = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  // Tests run against source. `UiElement.version` reads __VERSION__ (set by each package's
  // Vite build), and core's private `#env` import resolves to the dev build, as it does in a
  // consumer's dev server through the `development` condition.
  define: { __VERSION__: JSON.stringify(corePkg.version) },
  resolve: {
    alias: [{ find: /^#env$/, replacement: fromRoot('./packages/core/src/env.dev.ts') }],
  },
  test: {
    coverage: {
      provider: 'istanbul', // works in all three engines
      include: ['packages/*/src/**/*.ts'],
      exclude: [
        '**/*.test.ts',
        '**/*.test-d.ts',
        '**/*.stories.ts',
        '**/*.d.ts',
        '**/generated/**',
        // @heliumui/tokens tests with `node --test`, which Vitest coverage cannot see.
        'packages/tokens/**',
      ],
      thresholds: { lines: 90, branches: 85 },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          // TDD §21 lists packages/tokens here too. @heliumui/tokens runs its own `node --test`
          // suite (its `test` script), whose files Vitest cannot run, so it is left out until
          // it moves to Vitest. See docs/contributing/testing.md.
          include: [
            'packages/codegen/**/*.test.ts',
            'packages/{core,components}/src/**/*.node.test.ts',
            'packages/components/src/data-grid/model/**/*.test.ts',
            'scripts/**/*.test.ts',
          ],
          exclude: ['**/node_modules/**', '**/dist/**'],
        },
      },
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['packages/{core,components}/src/**/*.test.ts', 'tools/test/**/*.test.ts'],
          exclude: [
            '**/node_modules/**',
            '**/dist/**',
            '**/data-grid/model/**',
            '**/*.node.test.ts',
          ],
          setupFiles: ['tools/test/setup.ts'],
          browser: browser(['chromium', 'firefox', 'webkit']),
        },
      },
      // TODO(P0-40): add the `storybook` project once apps/docs (Storybook 10) exists:
      // {
      //   plugins: [storybookTest({ configDir: 'apps/docs/.storybook' })],  // @storybook/addon-vitest/vitest-plugin
      //   test: {
      //     name: 'storybook',
      //     setupFiles: ['apps/docs/.storybook/vitest.setup.ts'],
      //     browser: browser(['chromium']),
      //   },
      // },
    ],
  },
});
