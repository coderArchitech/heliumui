# Testing

One root [`vitest.config.ts`](../../vitest.config.ts) (Vitest 4, TDD §21) with these projects:

| Project | Runs | Files |
| --- | --- | --- |
| `node` | Pure logic, no DOM | `packages/codegen/**/*.test.ts`, `packages/{core,components}/src/**/*.node.test.ts`, `packages/components/src/data-grid/model/**/*.test.ts`, `scripts/**/*.test.ts` (the `new:component` generator), `apps/docs/{blocks,scripts}/**/*.test.ts` (doc block helpers, MDX check) |
| `browser` | Components, core and the test helpers in real Chromium, Firefox and WebKit (`@vitest/browser-playwright`) | `packages/{core,components}/src/**/*.test.ts` (minus `*.node.test.ts`), `tools/test/**/*.test.ts` |
| `storybook` | Every story as a test in Chromium: renders, `play` passes, no axe violations (`@storybook/addon-vitest` plugin), and in the light run the target-size check | `apps/docs/docs/**/*.mdx`, `apps/docs/stories/**/*.stories.ts`, `packages/components/src/**/*.stories.ts` (from `apps/docs/.storybook/main.ts`); see [docs-site.md](docs-site.md) |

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
- `emulateMedia(options)` and `emulateForcedColors(active)` (`test-utils/media`) emulate media features for the page through Playwright's `page.emulateMedia()`: forced colours, reduced motion, colour scheme. They call the `emulateMedia` browser command from [`tools/test/commands.ts`](../../tools/test/commands.ts), which the root config registers for the `browser` and `visual` projects. `emulateForcedColors()` resolves `false` where the engine cannot emulate forced colours, so a test skips instead of passing vacuously. `withForcedColors(context, body)` runs a test body with forced colours on and turns them off afterwards (skipping where unsupported); `highlightPaint(el)` reports whether an element has a `Highlight` background and its `forced-color-adjust`.
- `targetSizeFailures(root, options?)` and `findTargets()` (`test-utils/target-size`) implement the WCAG 2.5.8 check (below). Plain DOM code with no Vitest import, so Storybook's preview can use it.
- `testKeyboardMap(el, map, options?)` replays every key of every entry in an exported keyboard map with real key presses (`userEvent.keyboard`). Before each key it runs `options.setup` (default `el.focus()`) and checks that focus is inside `el`. After the press, `options.expect[key]` runs if it is given. Otherwise the press must have had a visible effect: focus moved, the element's light DOM or open shadow root changed, the `keydown` default was prevented, or a watched event fired (`click`, `input`, `change`, plus `options.events`). Keys in `options.expect` that are not in the map are an error. Combinations are written `Shift+Tab`.

The TDD gives only `testKeyboardMap(el, map)`. A key map holds descriptions, not expected results, so the helper adds the `setup`/`expect` options and the default "did something" check. Use `expect` for the exact assertion wherever it matters.

The helper types the map structurally (`KeyboardMapLike`) instead of importing `KeyboardMap` from `@heliumui/core`. Core's tests depend on `test-utils`, so the reverse dependency would be a workspace cycle.

### Dependency-rule exception

TDD §4 says no package may depend on or import `tools/*`, but TDD §21 has package tests use `tools/test`. `tools/check-deps` resolves this with `DEV_TOOLS = ['test-utils']`: packages and apps may list `test-utils` in `devDependencies` and import it from dev files (tests, stories, configs). Listing it in `dependencies` or importing it from shipped code still fails, as does a relative import into `tools/test`.

## Conventions

- `*.node.test.ts` next to the source runs in the `node` project. Use it for SSR-safety checks, for example `packages/core/src/ssr.node.test.ts` (core imports with no `window`/`document`).
- Server rendering (TDD §18, P2-37), in `packages/components/src/`:
  - `entries.node.test.ts` imports every JavaScript entry of `@heliumui/ui`'s `exports` in plain Node.
  - `ssr.node.test.ts` renders every element from a representative fixture (`FIXTURES`; a new element needs one) with `@lit-labs/ssr`, checks the Declarative Shadow DOM and that the output is stable, and keeps it as `__snapshots__/ssr/<tag>.html` (styles stripped). After a template change run `pnpm exec vitest run --project=node -u packages/components/src/ssr.node.test.ts` and review the diff.
  - `ssr-hydration.test.ts` (browser project) parses each snapshot with `setHTMLUnsafe`, hydrates it with `@lit-labs/ssr-client` and fails when any element's update rejects (Lit throws on a hydration mismatch) or the console reports one, and checks the server DOM is kept. Its input is the committed snapshot, so update snapshots first.
  - A render must not branch on light DOM in a way that changes the *template* between server and client: the server sees no children. Use attributes such as `?hidden` (as `ui-tree-item`'s chevron) instead of conditional templates, or `HasSlotController`, which keeps every wrapper for the hydrating render and prunes after it. Reading `this.children` and friends in `render`/`willUpdate` needs an `isServer` guard (the SSR DOM shim has none).
- Tests run against source. The root config defines `__VERSION__` and aliases core's private `#env` import to `env.dev.ts`, which is what a consumer's dev server resolves through the `development` condition. To test production behaviour, mock it: `vi.mock('#env', () => import('./env.prod.js'))` (see `env.prod.test.ts`).
- Vitest writes failure screenshots to `__screenshots__/` next to the test, and attachments to `.vitest-attachments/` (both git-ignored). Visual baselines live in `__visual__/` instead, so they can be committed while failure captures cannot.

## Visual regression (`visual` project)

TDD §21 and [ADR-010](../adr/0010-self-hosted-vitest-visual-tests.md): `*.visual.test.ts` files (the `browser` project excludes them) take `toMatchScreenshot()` captures in Chromium (with `--disable-partial-raster`), Firefox and WebKit, compared with baselines in `__visual__/<test file>/<name>-<engine>-linux.png` next to the test. The starter suite, [`packages/components/src/visual/reference.visual.test.ts`](../../packages/components/src/visual/reference.visual.test.ts), shoots the reference components (button, input, checkbox) in light, dark and high contrast, LTR and RTL; add a component by adding an entry to its `PANELS`.

- **Baselines come only from the Playwright image** (fonts differ everywhere else). Never commit baselines taken on your machine. To create or update them, add the **`update-snapshots`** label to the PR: [`visual-update.yml`](../../.github/workflows/visual-update.yml) runs `vitest run --project=visual --update` in the image and pushes the changed PNGs as one commit (`test(visual): update screenshot baselines`), then removes the label. Review the images in the PR diff. That push does not start CI (GITHUB_TOKEN); push another commit or close and reopen the PR.
- The `regenerate` job runs the PR's code read-only; the `commit` job runs no PR code and never fetches or checks out PR files: it accepts only PNG files at `__visual__` paths from the artifact (`tools/ci apply-visual`), then creates the commit on top of the PR head through the Git Data API and moves the branch only as a fast-forward (`tools/ci push-visual`), so it fails instead of overwriting a branch that moved. Same-repository PRs only.
- Locally, to look (not to update): `PW_CHROMIUM_PATH=/path/to/chromium pnpm exec vitest run --project=visual --browser=chromium` (the first run writes baselines and fails; delete them afterwards), or `docker run --rm --ipc=host -v "$PWD":/work -w /work mcr.microsoft.com/playwright:v1.65.1-noble pnpm exec vitest run --project=visual`.
- Not a PR check yet: there are no baselines until the first labelled run, and ADR-010 asks for three clean runs per engine in the image first. `nightly.yml` runs it every night. Then add a `visual` job to `ci.yml` and make it required.
- Forced colours (TDD §21: "a subset"): [`packages/components/src/visual/forced-colors.visual.test.ts`](../../packages/components/src/visual/forced-colors.visual.test.ts) shoots button, input, checkbox, radio group, switch, select, combobox, tabs, an open dialog, an open menu (first item focused from the keyboard), an open tooltip, a data grid with a selected row, and a keyboard focus ring, with `forced-colors: active` emulated (`emulateForcedColors`), in the light theme, left to right: 13 captures per engine, `<panel>-forced-colors-<engine>-linux.png`. Where an engine cannot emulate forced colours the test is skipped there and has no baseline (Chromium must support it, or the test fails). The baselines come from the same `update-snapshots` label as the others; until a labelled run has created them, a run without `--update` fails on these tests with "no reference screenshot", which is how R-05 treats every missing baseline.
- Every-story coverage is not in the visual suite yet.

## Accessibility checks (TDD §12)

Besides axe on every story and `testKeyboardMap`:

| Check | Where | What it asserts |
| --- | --- | --- |
| Target size (WCAG 2.5.8) | `storybook` project: the `afterEach` in [`apps/docs/.storybook/preview.ts`](../../apps/docs/.storybook/preview.ts), with `targetSizeFailures` from `test-utils/target-size` | After each story and its `play` function, with the page switched to **compact** density for two frames: every visible, enabled target in the story (native controls, links, ARIA widget roles, `tabindex` ≥ 0, roving-tab-index hosts), through shadow roots and open overlays, is at least 24 × 24 CSS px, or meets the spacing exception (a 24 px circle centred on it does not cross another target or another undersized target's circle). Targets inline in text are exempt; a target partly scrolled out of a scroll container is checked once it is scrolled into view and counts as an obstacle by its visible part; Storybook's own UI is left out, as for axe. The failure lists each target with its size and the target its circle crosses. It runs only in Vitest runs (`VITEST_STORYBOOK` set) and only in the light run of the theme sweep, because colour themes do not change sizes. There is no allow-list: the known small targets (pre-audit PA-14: checkbox boxes, small switch, row checkboxes, selectable tags) pass through the exception, which [`a11y/target-size.test.ts`](../../packages/components/src/a11y/target-size.test.ts) proves in the `browser` project by checking they are under 24 px and still pass, and that stacking them without spacing fails |
| Focus visible in forced colours (2.4.7, 1.4.11) | `browser` project: [`a11y/forced-colors-focus.test.ts`](../../packages/components/src/a11y/forced-colors-focus.test.ts) | With `forced-colors: active` emulated, every tab stop of every element shows an outline while it has keyboard focus and not after blur (on the focused element, a wrapper or a sibling part; forced colours drop `box-shadow`, so a shadow-only ring fails). Fixtures: the light DOM of every committed server snapshot (`__snapshots__/ssr`, so a new element is covered automatically) plus `EXTRA` fixtures for stops the snapshots do not reach (grid and table with data, open dialog and drawer, menu items, tabs, radios, tree items and segments by arrow keys). Fails if fewer than 80 stops were checked (86 when written). About 6 s in Chromium; skipped in an engine without forced-colours emulation |
| Forced-colours visuals | `visual` project, see above | Baselines for 13 panels |

Run them locally:

```sh
PW_CHROMIUM_PATH=/path/to/chromium pnpm exec vitest run --project=storybook          # light run: axe + target size
pnpm exec vitest run --project=browser --browser=chromium packages/components/src/a11y tools/test
```

## Deviations from TDD §21

- `packages/tokens` is not in the `node` project or in coverage. `@heliumui/tokens` tests with `node --test` (its own `test` script), and Vitest reports those files as "No test suite found". Put it back in both if tokens moves to Vitest.
- The `node` project also takes `packages/{core,components}/src/**/*.node.test.ts`, which the browser project excludes.
- `tools/test/**/*.test.ts` (tests for the helpers themselves) run in the browser project. They are outside the coverage `include`.

## Running the whole suite

`pnpm test` runs turbo with `--concurrency=1`. Core, `@heliumui/ui` and codegen each start Vitest from the root config, which launches Chromium, Firefox and WebKit; several of those runs at once crashed the browser processes on Windows (`0xC0000409`, "Browser connection was closed"). Running the packages one at a time is reliable. Revisit when CI (P0-44) shards browser tests per engine.

## Cross-framework e2e (Playwright)

TDD §15 and §21; task P0-43. The scenario contract (routes, test IDs) is in [`e2e/README.md`](../../e2e/README.md).

| Path | What |
| --- | --- |
| `apps/playground-react` | Vite with React 19 (`dist/react19`) and React 18 (`vite build --mode react18`, aliasing `react`/`react-dom` to the `react18`/`react-dom18` npm aliases), plus a Next.js App Router build (`.next/`) of the same `src/PilotForm.tsx` |
| `apps/playground-angular` | Angular 21 standalone app, OnPush; `dist/zoneless` (default) and `dist/zone` (`ng build -c zone`: `zone.js` polyfill and `provideZoneChangeDetection`) |
| `apps/playground-vue` | Vite (`dist/`) and Nuxt 4 SSR (`.output/`) builds of the same `src/PilotForm.vue` |
| `apps/playground-html` | No build: raw tags, the CDN autoloader, served with the TDD §26 CSP (Trusted Types) |
| `e2e/playgrounds.ts` | Projects, ports and serve commands; `node e2e/playgrounds.ts serve <project>` serves one |
| `e2e/playwright.config.ts` | One project per playground build; starts only the selected projects' servers |
| `e2e/fixtures.ts` | Fails a test on any console error or page error; the `pilot` and `settings` fixtures open the scenarios |
| `e2e/serve.ts` | Static server for Angular and HTML (SPA fallback, headers, mounts, CSP report collection) |

```sh
pnpm turbo run build --filter=./apps/playground-*...   # build the playgrounds and what they use
pnpm e2e                                               # every project
pnpm e2e --project=react19 e2e/input-form.spec.ts       # one project, one spec
PW_CHROMIUM_PATH=/path/to/chromium pnpm e2e             # a local Chromium (no `playwright install`)
```

Projects: `react19`, `react18`, `next`, `angular` (Zone.js), `angular-zoneless`, `vue`, `nuxt`, `html-cdn`. Deviations from TDD §21: Next.js lives in `playground-react` and Nuxt in `playground-vue` (as the playwright-e2e skill lays them out), and `nuxt` is a project of its own. Builds are served from production output (`vite preview`, `next start`, the Nitro server, `e2e/serve.ts`), not dev servers.

`checkbox-form.spec.ts` and `input-form.spec.ts` check that the inline error clears while the control still has focus (S2 report, finding 5, fixed in `FormAssociated`), and the specs submit with a real click right after fixing a field, which a late error removal (layout shift) used to swallow.

### Other engines and memory runs (nightly)

- `E2E_BROWSER=firefox` or `webkit` runs the same projects in that engine (Playwright's "Desktop Firefox"/"Desktop Safari" devices). PRs run Chromium; [`nightly.yml`](../../.github/workflows/nightly.yml) runs every project in all three.
- `E2E_SUITE=memory` runs the `e2e/*.memory.ts` heap checks instead of the specs. [`dialog.memory.ts`](../../e2e/dialog.memory.ts) opens and closes the overlays scenario's dialog 1,000 times through the framework's own handlers and fails when the JS heap (after forced GC, `Runtime.getHeapUsage` over CDP) grew more than 5% (TDD §21). Chromium only. It warms up with 300 cycles first: measured here, the heap grows by about 350 KB over the first few hundred cycles and then stays flat (1,000 and 3,000 cycles after a 50-cycle warm-up both ended about 355 KB higher), which is JIT and cache warm-up rather than a leak. Local run (Chromium 158): html-cdn +1.2%, react19 +1.8%.

```sh
E2E_SUITE=memory PW_CHROMIUM_PATH=/path/to/chromium pnpm e2e --project=html-cdn   # MEMORY_CYCLES, MEMORY_WARMUP to change counts
```
