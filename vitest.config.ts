// Root Vitest 4 config (TDD §21): one config, three projects.
//   pnpm vitest --project=node
//   pnpm vitest --project=browser                       # Chromium, Firefox and WebKit
//   pnpm vitest --project=browser --browser=chromium <path>   # fast loop
//   pnpm vitest --project=storybook                     # every story as a test (Chromium)
// Packages run their slice from their own directory: `vitest run --root ../.. <path>`.
import { fileURLToPath } from 'node:url';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import corePkg from './packages/core/package.json' with { type: 'json' };
import { commands } from './tools/test/commands.ts';

type Engine = 'chromium' | 'firefox' | 'webkit';

// `commands`: browser commands from test-utils (`emulateMedia`, for forced colours).
const browser = (engines: Engine[]) => ({
  enabled: true,
  headless: true,
  provider: playwright(),
  commands,
  instances: engines.map((engine) => ({ browser: engine })),
});

/**
 * A Chromium other than the one Playwright downloaded, for machines that cannot run
 * `playwright install` (`PW_CHROMIUM_PATH=/path/to/chromium`). Only the Chromium-only
 * storybook project uses it; CI runs in the Playwright image and leaves it unset.
 */
const chromiumPath = process.env.PW_CHROMIUM_PATH;
const chromium = () => ({
  enabled: true,
  headless: true,
  provider: playwright(
    chromiumPath
      ? { launchOptions: { executablePath: chromiumPath, args: ['--no-sandbox'] } }
      : undefined,
  ),
  instances: [{ browser: 'chromium' as const }],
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
            'tools/minify-css/**/*.test.ts',
            'packages/{core,components}/src/**/*.node.test.ts',
            'packages/components/src/data-grid/model/**/*.test.ts',
            'scripts/**/*.test.ts',
            'apps/docs/{blocks,scripts}/**/*.test.ts',
            'apps/benchmarks/src/**/*.test.ts',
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
            '**/*.visual.test.ts',
          ],
          setupFiles: ['tools/test/setup.ts'],
          browser: browser(['chromium', 'firefox', 'webkit']),
        },
      },
      {
        // Visual regression (TDD §21, ADR-010): screenshots compared with baselines committed in
        // `__visual__/` (not `__screenshots__/`, which holds ignored failure captures). Baselines
        // only from the Playwright image; visual-update.yml regenerates them. Not part of PR CI
        // yet: nightly.yml runs it, and it becomes a required check once ADR-010's three clean
        // runs per engine have passed in the image.
        extends: true,
        test: {
          name: 'visual',
          include: ['packages/components/src/**/*.visual.test.ts'],
          setupFiles: ['tools/test/setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            commands,
            screenshotFailures: false,
            expect: {
              toMatchScreenshot: {
                resolveScreenshotPath: ({
                  root,
                  testFileDirectory,
                  testFileName,
                  arg,
                  browserName,
                  platform,
                  ext,
                }) =>
                  `${root}/${testFileDirectory}/__visual__/${testFileName}/${arg}-${browserName}-${platform}${ext}`,
              },
            },
            instances: [
              {
                browser: 'chromium',
                // Without it consecutive captures alternate between two images (spike S8).
                provider: playwright({
                  launchOptions: {
                    ...(chromiumPath ? { executablePath: chromiumPath } : {}),
                    args: ['--disable-partial-raster', ...(chromiumPath ? ['--no-sandbox'] : [])],
                  },
                }),
              },
              { browser: 'firefox', provider: playwright() },
              { browser: 'webkit', provider: playwright() },
            ],
          },
        },
      },
      {
        // Every story in apps/docs (and next to components) renders, runs its `play` function,
        // and passes axe (`parameters.a11y.test = 'error'`). Since Storybook 10.3 the plugin
        // applies the preview annotations itself, so there is no vitest.setup.ts (TDD §21 lists one).
        plugins: [storybookTest({ configDir: fromRoot('./apps/docs/.storybook') })],
        test: {
          name: 'storybook',
          browser: chromium(),
        },
      },
    ],
  },
});
