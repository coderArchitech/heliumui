# Testing

One root [`vitest.config.ts`](../../vitest.config.ts) (Vitest 4, TDD §21) with these projects:

| Project | Runs | Files |
| --- | --- | --- |
| `node` | Pure logic, no DOM | `packages/codegen/**/*.test.ts`, `packages/{core,components}/src/**/*.node.test.ts`, `packages/components/src/data-grid/model/**/*.test.ts`, `scripts/**/*.test.ts` (the `new:component` generator), `apps/docs/{blocks,scripts}/**/*.test.ts` (doc block helpers, MDX check) |
| `browser` | Components, core and the test helpers in real Chromium, Firefox and WebKit (`@vitest/browser-playwright`) | `packages/{core,components}/src/**/*.test.ts` (minus `*.node.test.ts`), `tools/test/**/*.test.ts` |
| `storybook` | Every story as a test in Chromium: renders, `play` passes, no axe violations (`@storybook/addon-vitest` plugin) | `apps/docs/docs/**/*.mdx`, `apps/docs/stories/**/*.stories.ts`, `packages/components/src/**/*.stories.ts` (from `apps/docs/.storybook/main.ts`); see [docs-site.md](docs-site.md) |

Coverage: istanbul, `packages/*/src/**/*.ts`, thresholds 90% lines and 85% branches. It only runs with `--coverage`.

## Commands

| Command | What |
| --- | --- |
| `pnpm test` | `turbo run test`: each package runs its own slice |
| `pnpm vitest --project=browser` | All browser tests in all three engines |
| `pnpm vitest --project=browser --browser=chromium packages/core/src/define.test.ts` | Fast loop |
| `pnpm vitest --project=node` | Node tests |
| `pnpm vitest --project=storybook` | Stories as tests (`STORYBOOK_THEME=dark` for another theme; `PW_CHROMIUM_PATH` for a local Chromium) |
| `pnpm vitest run --coverage` | Everything, with coverage thresholds |

First run on a new machine: `pnpm exec playwright install chromium firefox webkit`.

A package's `test` script runs the root config filtered to its own directory: `vitest run --root ../.. packages/core/`. Vitest finds the root config by walking up. `--root ../..` makes the project globs resolve from the workspace root.

## Helpers (`tools/test`, package `test-utils`)

TDD §21 puts the shared helpers in `tools/test`. They are a private workspace package named `test-utils`, imported by name from tests:

```ts
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
```

Add `"test-utils": "workspace:*"` to the package's `devDependencies`.

- `fixture(template)` renders a Lit template into a new host in `document.body` and returns the first element after `updateComplete` resolves. `tools/test/setup.ts` (the browser project's setup file) removes every host after each test.
- `testKeyboardMap(el, map, options?)` replays every key of every entry in an exported keyboard map with real key presses (`userEvent.keyboard`). Before each key it runs `options.setup` (default `el.focus()`) and checks that focus is inside `el`. After the press, `options.expect[key]` runs if it is given. Otherwise the press must have had a visible effect: focus moved, the element's light DOM or open shadow root changed, the `keydown` default was prevented, or a watched event fired (`click`, `input`, `change`, plus `options.events`). Keys in `options.expect` that are not in the map are an error. Combinations are written `Shift+Tab`.

The TDD gives only `testKeyboardMap(el, map)`. A key map holds descriptions, not expected results, so the helper adds the `setup`/`expect` options and the default "did something" check. Use `expect` for the exact assertion wherever it matters.

The helper types the map structurally (`KeyboardMapLike`) instead of importing `KeyboardMap` from `@heliumui/core`. Core's tests depend on `test-utils`, so the reverse dependency would be a workspace cycle.

### Dependency-rule exception

TDD §4 says no package may depend on or import `tools/*`, but TDD §21 has package tests use `tools/test`. `tools/check-deps` resolves this with `DEV_TOOLS = ['test-utils']`: packages and apps may list `test-utils` in `devDependencies` and import it from dev files (tests, stories, configs). Listing it in `dependencies` or importing it from shipped code still fails, as does a relative import into `tools/test`.

## Conventions

- `*.node.test.ts` next to the source runs in the `node` project. Use it for SSR-safety checks, for example `packages/core/src/ssr.node.test.ts` (core imports with no `window`/`document`).
- Tests run against source. The root config defines `__VERSION__` and aliases core's private `#env` import to `env.dev.ts`, which is what a consumer's dev server resolves through the `development` condition. To test production behaviour, mock it: `vi.mock('#env', () => import('./env.prod.js'))` (see `env.prod.test.ts`).
- Vitest writes failure screenshots to `__screenshots__/` next to the test, and attachments to `.vitest-attachments/` (git-ignored). Delete the failure screenshots; do not commit them. `__screenshots__/` is not ignored, because visual baselines will live there.

## Deviations from TDD §21

- `packages/tokens` is not in the `node` project or in coverage. `@heliumui/tokens` tests with `node --test` (its own `test` script), and Vitest reports those files as "No test suite found". Put it back in both if tokens moves to Vitest.
- The `node` project also takes `packages/{core,components}/src/**/*.node.test.ts`, which the browser project excludes.
- `tools/test/**/*.test.ts` (tests for the helpers themselves) run in the browser project. They are outside the coverage `include`.

## Running the whole suite

`pnpm test` runs turbo with `--concurrency=1`. Core, `@heliumui/ui` and codegen each start Vitest from the root config, which launches Chromium, Firefox and WebKit; several of those runs at once crashed the browser processes on Windows (`0xC0000409`, "Browser connection was closed"). Running the packages one at a time is reliable. Revisit when CI (P0-44) shards browser tests per engine.
