// Cross-framework e2e (TDD §21): every spec runs against every playground build, one
// Playwright project each. Build first, then:
//   pnpm exec playwright test -c e2e/playwright.config.ts [--project=react19]
// Only the selected projects' servers start. PW_CHROMIUM_PATH picks a local Chromium for
// machines that cannot run `playwright install`; CI uses the Playwright image's browsers.
import { defineConfig, devices } from '@playwright/test';

import { PLAYGROUNDS, selectedProjects } from './playgrounds.ts';

const ci = !!process.env.CI;
const chromiumPath = process.env.PW_CHROMIUM_PATH;
const selected = selectedProjects(process.argv);

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  outputDir: '../test-results',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0, // flakiness policy: one retry in CI, none locally
  reporter: ci ? [['github'], ['list']] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    trace: ci ? 'retain-on-first-failure' : 'retain-on-failure',
    launchOptions: chromiumPath
      ? { executablePath: chromiumPath, args: ['--no-sandbox'] }
      : undefined,
  },
  projects: PLAYGROUNDS.map((p) => ({
    name: p.name,
    use: { baseURL: `http://127.0.0.1:${p.port}` },
  })),
  webServer: PLAYGROUNDS.filter((p) => selected.has(p.name)).map((p) => ({
    command: p.command,
    cwd: '..',
    url: `http://127.0.0.1:${p.port}/`,
    env: p.env,
    reuseExistingServer: !ci,
    timeout: 60_000,
    stdout: 'ignore',
    stderr: 'pipe',
  })),
});
