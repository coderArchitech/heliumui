# Benchmarks

TDD §25 "Render benchmarks"; task R-07. Code: [`apps/benchmarks`](../../apps/benchmarks).

## Render benchmarks (Tachometer)

The benchmarks are data in [`apps/benchmarks/src/benchmarks.ts`](../../apps/benchmarks/src/benchmarks.ts): name, the components the page loads, the page module and the rule. A benchmark whose components are not built yet is skipped with its reason and switches on by itself when they land.

| Benchmark | Measures | Rule in CI | State |
| --- | --- | --- | --- |
| `render-1000-buttons` | Define, render and paint 1,000 `ui-button` | ≤ 5% slower than the base; 30 ms budget reported only (decided in the R-10 sign-off, see below) | Runs |
| `form-200-fields` | Upgrade and first render of 100 `ui-input` + 100 `ui-checkbox` | ≤ 5% slower than the base; no long task > 50 ms in the median run | Runs |
| `select-open-10k` | Open a `ui-combobox` with 10,000 options to first paint of the panel | ≤ 5% slower; 50 ms budget (blocking) | Runs |
| `dialog-cycle-100` | Open and close 100 `ui-dialog` | ≤ 5% slower | Runs |
| `grid-100k-scroll` | Scroll a 100,000 × 20 grid for 5 s (Playwright trace, `pnpm --filter benchmarks grid-scroll`) | ≥ 58 fps average, no frame > 50 ms | Runs locally; not in CI yet |

How a run works (`pnpm --filter benchmarks bench`):

1. `scripts/build.ts` bundles one page per benchmark and implementation with esbuild (minified, `production` condition) into `dist/<impl>/<name>.html`. `pr` is this checkout; `main` is the checkout in `BENCH_BASE_DIR`, when it has a built `@heliumui/ui`. An esbuild plugin resolves `@heliumui/*` through that checkout's `exports`, so each side is measured with its own Lit and core.
2. Each page loads the components inside the timed region and records `performance.measure('<name>')` (plus `form-200-fields:longest-task`, the longest task from a `longtask` observer).
3. `scripts/bench.ts` starts chromedriver, runs Tachometer once per benchmark with the `pr` and `main` pages side by side (30 samples, auto-sampling up to 2 minutes until the ±5% question is settled), then writes a Markdown table (job summary, `BENCH_REPORT`) and exits 1 when a rule fails.

In CI (`quality-gates`), the base commit is checked out with `git worktree`, installed and built (`turbo run build --filter=@heliumui/ui...`); the runner's Chrome and its matching chromedriver (`$CHROMEWEBDRIVER`) run the benchmarks. While the base branch has no components, the table shows PR numbers only.

### Local runs

```sh
pnpm turbo run build --filter=@heliumui/ui...
PW_CHROMIUM_PATH=/path/to/chromium pnpm --filter benchmarks smoke   # Playwright: pages work, medians
CHROMEDRIVER=/path/to/chromedriver CHROME_BIN=/path/to/chrome pnpm --filter benchmarks bench
BENCH_BASE_DIR=../heliumui-main pnpm --filter benchmarks bench      # against another built checkout
```

chromedriver must match Chrome's major version; `CHROMEDRIVER_DISABLE_BUILD_CHECK=1` lets an older driver run a newer Chrome for a local look (not for CI).

### Decisions and deviations from TDD §25

- **Absolute budgets block, with one documented exception** (R-10). A budget fails when the whole 95% confidence interval of the mean is over it. `select-open-10k` (≤ 50 ms) blocks. `render-1000-buttons` (≤ 30 ms) has `budgetReportOnly` with its reason: no shadow-DOM component meets it (see "R-10 performance pass" below), so it reports until it is measured on reference hardware (R-10 sign-off, 2026-12-16); the regression rule against the base still blocks. `budgetReportOnly` needs a recorded product decision, never a way to get a PR through.
- **`select-open-10k` measures `ui-combobox`** (TDD §20 as built, P1-20): `ui-select` renders the app's light-DOM `ui-option` elements and does not virtualise, so 10,000-option lists belong in the combobox, which renders only the rows in view.
- **Long tasks gate on the median run.** One run in a few has a 55–65 ms task in the authoring container (the 200 upgrades land in one task); a "worst sample" rule would fail at random. The worst run is in the table. R-10 found the median itself at the limit under Tachometer (see below).
- **Regression = the whole 95% confidence interval is past +5%** (Tachometer's `percentChange.low > 5`), so an inconclusive run does not fail.
- **Tachometer is patched** (`patches/tachometer@0.7.2.patch`, pnpm `patchedDependencies`): with a `remoteUrl` it no longer imports the `chromedriver` npm package, whose version would have to match the runner's Chrome and whose install script pnpm blocks. `bench.ts` starts the driver and passes its URL.
- **`grid-100k-scroll`** records frames with `requestAnimationFrame` and saves a Chromium trace (`dist/grid-100k-scroll.trace.json`); it is not wired into CI until the grid renderer exists (then add it to `quality-gates` or `nightly.yml`, R-04).

### R-10 performance pass (2026-12-15)

Authoring container, 4 vCPUs, Chromium 158 headless (smoke: Playwright, 15 runs) and Tachometer (chromedriver 147 with `CHROMEDRIVER_DISABLE_BUILD_CHECK=1`, PR only).

| Benchmark | Result here | Rule | State |
| --- | --- | --- | --- |
| `render-1000-buttons` | 88–99 ms (Tachometer 95% CI), 88–97 ms median (smoke) | 30 ms budget | Over; report-only by decision (below) |
| `form-200-fields` | 44–51 ms (Tachometer 95% CI, without the forced layout); longest task median 0 ms in Tachometer and smoke, worst 62 ms | No long task > 50 ms (median run) | Pass (was 50.5 ms with the forced layout) |
| `select-open-10k` | 6.5–9.5 ms (`ui-combobox`) | 50 ms budget | Pass |
| `dialog-cycle-100` | 85–101 ms | Regression only | Pass |
| `grid-100k-scroll` | 40.6 fps, worst frame 33.5 ms | ≥ 58 fps, no frame > 50 ms | Accepted here; re-check with GPU raster before R-12 |

Why these needed people rather than code, and what was decided (sign-off, 2026-12-16):

- **1,000 buttons in 30 ms.** Same harness, same container: 1,000 native `<button>` elements take ~23 ms (a frame is up to 16.7 ms of it), and 1,000 minimal Lit elements (`<button><slot></slot></button>`, one style rule) take ~56 ms. `ui-button` takes ~92 ms. A trace splits it into script ~34 ms (spread over Lit's template cloning, `attachInternals`, the slot controller and event listeners, with no single hot spot), style ~14 ms and layout ~17 ms. Writing the three default attributes (`useDefault`) changed nothing measurable (94.5 vs 95.1 ms interleaved). The budget is below what one shadow root per element costs, so it needed a product decision, not a code change. **Decision:** keep the 30 ms target report-only (`budgetReportOnly`) until it is measured on reference hardware; the regression rule against the base still blocks.
- **Long task in `form-200-fields`.** Defining the elements upgrades all 200 in one task, and Lit's first renders run in that task's microtasks; the page then forces style and layout (`layout()`) in the same task. In a trace the task is ~46 ms: script ~10 ms in functions plus ~20 ms of define/upgrade and module work, style 7 ms, layout 5 ms, GC 2.5 ms. The forced layout is the harness's (a real page lays out in the next rendering task), so without it the upgrade task would be ~34 ms. **Decision:** measure without the forced layout. The page no longer calls `layout()`; the browser's own rendering step still lays the form out before `nextPaint()` resolves, so the timed region includes it, in a separate task as on a real page. The long-task rule keeps blocking.
- **Grid scroll at 58 fps.** The container rasterises in software: a plain, static 3,000 × 20 HTML `<table>` scrolled the same way reaches 32 fps, while `ui-data-grid` with 100,000 rows reaches 40 fps; an empty page reaches 60 fps. The grid already uses `contain: strict` on the scroller and the cells. **Decision:** accept the result here, since the grid beats a static table in the same container, and re-check on a machine with GPU raster before the release candidate (R-12).

Size: every size-limit entry and every adapter entry passes (`pnpm size`). The tightest adapter entries are the Angular `UiDataGridComponent` (276 of 300 B) and the Angular shared forms code (1,226 of 1,500 B); every other adapter entry has 170 B or more. Headroom of every size-limit entry, tightest first:

<details><summary>Size-limit headroom, 2026-12-15 (82 entries)</summary>

| Entry | Size (B, brotli) | Limit (B) | Headroom (B) |
| --- | --- | --- | --- |
| @heliumui/core/localize (shared controller, incremental) | 1495 | 1500 | 5 |
| ui-button (incremental, simple) | 1490 | 1500 | 10 |
| ui-split-button (incremental, simple) | 1478 | 1500 | 22 |
| ui-icon (incremental, simple) | 1469 | 1500 | 31 |
| runtime (lit + base core used by components) | 6967 | 7000 | 33 |
| ui-breadcrumb-item + ui-breadcrumbs (incremental, simple) | 1435 | 1500 | 65 |
| ui-alert (incremental, simple) | 1355 | 1500 | 145 |
| ui-icon-button (incremental, simple) | 1192 | 1500 | 308 |
| ui-tag (incremental, simple) | 1185 | 1500 | 315 |
| ui-details (incremental, simple) | 1151 | 1500 | 349 |
| @heliumui/core/overlay (shared controller, incremental) | 1573 | 2000 | 427 |
| ui-option + ui-option-group + ui-select (incremental, medium) | 3537 | 4000 | 463 |
| ui-menu + ui-menu-group + ui-menu-item (incremental, medium) | 3511 | 4000 | 489 |
| ui-stat (incremental, simple) | 991 | 1500 | 509 |
| ui-button-group (incremental, simple) | 984 | 1500 | 516 |
| ui-file-upload (incremental, medium) | 3473 | 4000 | 527 |
| ui-progress (incremental, simple) | 968 | 1500 | 532 |
| @heliumui/core/date (shared controller, incremental) | 963 | 1500 | 537 |
| shared runtime (lit + all core used by components) | 12438 | 13000 | 562 |
| @heliumui/core/virtualizer (shared controller, incremental) | 932 | 1500 | 568 |
| ui-avatar (incremental, simple) | 909 | 1500 | 591 |
| ui-link (incremental, simple) | 875 | 1500 | 625 |
| ui-card (incremental, simple) | 864 | 1500 | 636 |
| ui-avatar-group (incremental, simple) | 842 | 1500 | 658 |
| ui-badge (incremental, simple) | 816 | 1500 | 684 |
| ui-accordion (incremental, simple) | 814 | 1500 | 686 |
| ui-relative-time (incremental, simple) | 807 | 1500 | 693 |
| ui-empty-state (incremental, simple) | 715 | 1500 | 785 |
| @heliumui/core/roving-tabindex (shared controller, incremental) | 687 | 1500 | 813 |
| @heliumui/core/position-fallback (shared controller, incremental) | 683 | 1500 | 817 |
| ui-divider (incremental, simple) | 680 | 1500 | 820 |
| ui-skeleton (incremental, simple) | 640 | 1500 | 860 |
| ui-format-date (incremental, simple) | 636 | 1500 | 864 |
| ui-grid (incremental, simple) | 597 | 1500 | 903 |
| ui-description-list (incremental, simple) | 593 | 1500 | 907 |
| ui-number-input (incremental, medium) | 3067 | 4000 | 933 |
| @heliumui/core/presence (shared controller, incremental) | 534 | 1500 | 966 |
| ui-calendar (incremental, medium) | 3032 | 4000 | 968 |
| @heliumui/core/typeahead (shared controller, incremental) | 514 | 1500 | 986 |
| ui-format-number (incremental, simple) | 511 | 1500 | 989 |
| ui-spinner (incremental, simple) | 468 | 1500 | 1032 |
| ui-stack (incremental, simple) | 457 | 1500 | 1043 |
| @heliumui/core/announce (shared controller, incremental) | 372 | 1500 | 1128 |
| ui-tree + ui-tree-item (incremental, medium) | 2852 | 4000 | 1148 |
| @heliumui/core/modal (shared controller, incremental) | 343 | 1500 | 1157 |
| @heliumui/core/resize (shared controller, incremental) | 329 | 1500 | 1171 |
| ui-theme (incremental, simple) | 282 | 1500 | 1218 |
| ui-tab + ui-tab-panel + ui-tabs (incremental, medium) | 2776 | 4000 | 1224 |
| ui-visually-hidden (incremental, simple) | 232 | 1500 | 1268 |
| ui-list (incremental, medium) | 2697 | 4000 | 1303 |
| ui-radio + ui-radio-group (incremental, medium) | 2426 | 4000 | 1574 |
| ui-toast + ui-toast-region (incremental, medium) | 2384 | 4000 | 1616 |
| ui-data-grid filtering (loaded on demand) | 1330 | 3000 | 1670 |
| ui-table (incremental, medium) | 2274 | 4000 | 1726 |
| ui-dialog (incremental, medium) | 2221 | 4000 | 1779 |
| ui-step + ui-stepper (incremental, medium) | 2113 | 4000 | 1887 |
| ui-input (incremental, medium) | 1942 | 4000 | 2058 |
| ui-app-shell (incremental, medium) | 1869 | 4000 | 2131 |
| ui-side-nav + ui-side-nav-group + ui-side-nav-item (incremental, medium) | 1838 | 4000 | 2162 |
| ui-switch (incremental, medium) | 1814 | 4000 | 2186 |
| ui-data-grid column-menu (loaded on demand) | 813 | 3000 | 2187 |
| ui-checkbox-group (incremental, medium) | 1791 | 4000 | 2209 |
| ui-textarea (incremental, medium) | 1762 | 4000 | 2238 |
| ui-pagination (incremental, medium) | 1689 | 4000 | 2311 |
| ui-checkbox (incremental, medium) | 1686 | 4000 | 2314 |
| ui-tooltip (incremental, medium) | 1617 | 4000 | 2383 |
| ui-data-grid model/csv (loaded on demand) | 606 | 3000 | 2394 |
| ui-popover (incremental, medium) | 1603 | 4000 | 2397 |
| ui-data-grid column-reorder (loaded on demand) | 416 | 3000 | 2584 |
| ui-field (incremental, medium) | 1385 | 4000 | 2615 |
| ui-virtual-list (incremental, medium) | 1251 | 4000 | 2749 |
| ui-data-grid editing (loaded on demand) | 239 | 3000 | 2761 |
| ui-data-grid column-resize (loaded on demand) | 208 | 3000 | 2792 |
| ui-segment + ui-segmented-control (incremental, medium) | 1138 | 4000 | 2862 |
| ui-drawer (incremental, medium) | 1084 | 4000 | 2916 |
| ui-combobox (incremental, complex) | 4763 | 8000 | 3237 |
| tokens: light theme | 1696 | 6000 | 4304 |
| ui-date-picker (incremental, complex) | 3331 | 8000 | 4669 |
| ui-multi-select (incremental, complex) | 2019 | 8000 | 5981 |
| ui-date-range-picker (incremental, complex) | 2013 | 8000 | 5987 |
| ui-data-grid (incremental, grid) | 12964 | 20000 | 7036 |
| all P0 components together | 33171 | 45000 | 11829 |

</details>

Bytes won back without behaviour changes: the base runtime 6,999 → 6,967 B (`css` templates in `@heliumui/core` now minified at build time like component styles, and `emit()` no longer spells out the default `cancelable: false`), `@heliumui/core/localize` 1,500 → 1,495 B (`attributeFilter` implies `attributes: true`). Brotli is not monotonic at this scale: several other rewrites made the bundle larger and were dropped.

### Nightly trends

`nightly.yml` runs both suites on `main` every night and keeps a history of the numbers (`tools/ci bench-trend`, artifact `bench-history`). The job summary compares tonight with last night and with the median of the previous seven nights and flags drift over 10%. It only reports; the PR gates above are what block regressions ([ci.md](ci.md#nightly-nightlyyml)).

## Competitor comparison

TDD §25 "Competitor comparison"; task R-13. Code: [`apps/benchmarks/compare`](../../apps/benchmarks/compare), part of the `benchmarks` package. The competitor versions are exact pins in [`apps/benchmarks/package.json`](../../apps/benchmarks/package.json), bumped deliberately and at least 3 days old for pnpm `minimumReleaseAge`: Web Awesome 3.15.0, Shoelace 2.20.1, Material Web 2.5.0. (TDD §25 put them in `compare/package.json`; a separate package could not share the build helpers with `apps/benchmarks`, because the TDD §4 dependency rules forbid depending on another app.)

The components are data in [`compare/src/components.ts`](../../apps/benchmarks/compare/src/components.ts): per library, the modules that define the elements (component JS only), the element measured, and one instance as text and attributes, or as markup for components with children (options, tabs, items); `{i}` is the instance number. `props` sets JSON data that only a property takes (`options`, `rows`), inside the timed region. A case renders 1,000 instances unless it sets `count` (100 for composites, ten data grids, one page), and its `note` says what differs between the libraries. A library without an equivalent leaves its entry out.

Since R-14 the set is button, input, checkbox, select, dialog, tabs, menu, tooltip, combobox, date picker, data grid and a typical B2B settings page (tabs, 12 text fields, 4 selects, 6 checkboxes, 2 switches, buttons and a closed dialog), each built from the library's own elements with the same content. The pinned packages have no combobox, date picker or data grid, and Material Web has no tooltip, so those rows show heliumui alone. Results and method on the docs site: `apps/docs/docs/benchmarks/comparison.mdx` (Storybook "Benchmarks/Comparison"). The harness inserts the instance markup with `innerHTML` on a `<template>`: the TDD §26 markup-sink lint rule is turned off for that one line with its reason (static markup from `components.ts`, in a page only the harness loads).

`pnpm --filter benchmarks compare`:

- **Size:** esbuild bundles each entry on its own (minified ESM, `production` condition, Lit and every import included, theme CSS excluded for every library) and reports min, gzip (level 9) and brotli (quality 11).
- **Render:** Playwright's Chromium (or `PW_CHROMIUM_PATH`), a fresh page per sample, the bundle added with `page.addScriptTag`; the time from creating 1,000 instances to the frame after they are rendered and laid out. Median of `COMPARE_RUNS` (15 locally, 21 in CI); the heliumui PR and base builds, which gate the PR, get `COMPARE_GATE_RUNS` (51 in CI; competitors stay at 21, as they are report-only); each run measures every library once in a rotating order, so machine drift does not favour one. The PR and base builds of a component are measured back to back in every run and take turns going first, so each run gives one PR/base pair taken at the same machine speed.
- **heliumui vs base:** with `BENCH_BASE_DIR` (set by `quality-gates`), heliumui is also bundled from the base checkout. Brotli more than 1% larger is a regression. For render time the gate uses the paired ratios (PR time ÷ base time, one per run): the reported change is their median, with a 95% confidence interval from the sign test's order statistics (the 6th and 16th of 21 ratios). Render is a regression when the median ratio is over +5% and the whole interval is above 0% (the PR is slower with 95% confidence, and by more than 5% at the best estimate). A regression fails the step unless the PR has the `perf-regression-accepted` label (read live through the API, so add the label and re-run the job). Competitor numbers are report-only. Until December 2026 the rule was "median more than 5% slower and one-sided Mann–Whitney p < 0.05". It treated the two sets of samples as independent, so drift in the runner's speed during the job read as a difference, and identical code failed it in about one run in three on PRs #22 and #24 (tooltip +6.5% and then input +6.2% on #24, components it does not touch). Checked before the change, on this repository's dev container with 21 runs: four A/A runs of 8 components (identical builds on both sides) flagged nothing under either rule; with the PR samples scaled up to simulate a real slowdown, the new rule flags 19/32 cases at +6%, 29/32 at +8% and 31/32 at +10%, the same as the old rule (19, 30, 31). A stricter rule that needs the whole interval above +5% flagged only 7/32 at +8% and was not used. `quality-gates` uploads `compare.json` (every sample of both builds) as the `compare-json` artifact, kept 30 days, so the false-alarm rate on CI runners can be checked from real runs. On CI runners a single PR/base pair varies far more than locally: the first CI run of the paired gate, at 21 runs, had 95% intervals of about ±4–8% for most components and ±12% for tooltip and the B2B page, so it would often miss a real 6–8% slowdown. The interval narrows with the square root of the runs, so 51 runs bring those to about ±2.5–5% and ±7.5%, for about 3 more minutes of `quality-gates`.
- **Output:** `dist/compare.md` and `dist/compare.json`; the table goes to the job summary, and a later step posts or updates one PR comment (found by the `<!-- heliumui-compare -->` marker) with `GITHUB_TOKEN`. Only `quality-gates` gets `pull-requests: write`; fork PRs get the summary but no comment.

The `perf-regression-accepted` label also turns Tachometer failures into a report (same rule in TDD §25). Put the reason in the PR description.

### Findings so far

- **Checkbox, 2026-12-03.** The first run had Shoelace's checkbox rendering 1,000 instances faster than `ui-checkbox` (~106 vs ~126 ms). A trace split the time into script ~29 ms, style ~22 ms and layout ~44 ms (Shoelace: 28 / 17 / 16). The layout came from an SVG glyph in every box (hidden with `visibility`, still laid out), a CSS grid to stack glyph and box, and an `inline-flex` label inside a line box; the script from attribute writes for defaults (`size="md"`, `hint=""`, removing absent boolean attributes) and a second `setFormValue`. After the fix (glyph only when shown, flexbox, `useDefault` on reflected properties): ~74 ms, layout 12.5 ms. Lessons for new components: render glyphs only when visible, prefer flexbox to grid for small fixed layouts in components rendered in bulk, and give reflected properties with defaults `useDefault: true`.

