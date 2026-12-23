# Benchmarks

TDD §25 "Render benchmarks"; task R-07. Code: [`apps/benchmarks`](../../apps/benchmarks).

## Render benchmarks (Tachometer)

The benchmarks are data in [`apps/benchmarks/src/benchmarks.ts`](../../apps/benchmarks/src/benchmarks.ts): name, the components the page loads, the page module and the rule. A benchmark whose components are not built yet is skipped with its reason and switches on by itself when they land.

| Benchmark | Measures | Rule in CI | State |
| --- | --- | --- | --- |
| `render-1000-buttons` | Define, render and paint 1,000 `ui-button` | ≤ 5% slower than the base; 30 ms median budget reported | Runs |
| `form-200-fields` | Upgrade and first render of 100 `ui-input` + 100 `ui-checkbox` | ≤ 5% slower than the base; no long task > 50 ms in the median run | Runs |
| `select-open-10k` | Open a `ui-select` with 10,000 options to first paint of the panel | ≤ 5% slower; 50 ms budget reported | Scaffold, skipped until P1-20 |
| `dialog-cycle-100` | Open and close 100 `ui-dialog` | ≤ 5% slower | Scaffold, skipped until P1-24 |
| `grid-100k-scroll` | Scroll a 100,000 × 20 grid for 5 s (Playwright trace, `pnpm --filter benchmarks grid-scroll`) | ≥ 58 fps average, no frame > 50 ms | Scaffold, skipped until P2-02 |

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

- **Absolute budgets are report-only** (`render-1000-buttons` ≤ 30 ms, `select-open-10k` ≤ 50 ms). The regression rule against the base is blocking. `render-1000-buttons` measures about 65–75 ms in the authoring container (Chromium 158, includes a frame), so the budget is not met yet; R-10 makes every budget green and then turns these on.
- **Long tasks gate on the median run.** One run in a few has a 55–65 ms task in the authoring container (the 200 upgrades land in one task); a "worst sample" rule would fail at random. The worst run is in the table; R-10 brings it under 50 ms.
- **Regression = the whole 95% confidence interval is past +5%** (Tachometer's `percentChange.low > 5`), so an inconclusive run does not fail.
- **Tachometer is patched** (`patches/tachometer@0.7.2.patch`, pnpm `patchedDependencies`): with a `remoteUrl` it no longer imports the `chromedriver` npm package, whose version would have to match the runner's Chrome and whose install script pnpm blocks. `bench.ts` starts the driver and passes its URL.
- **`grid-100k-scroll`** records frames with `requestAnimationFrame` and saves a Chromium trace (`dist/grid-100k-scroll.trace.json`); it is not wired into CI until the grid renderer exists (then add it to `quality-gates` or `nightly.yml`, R-04).

### Nightly trends

`nightly.yml` runs both suites on `main` every night and keeps a history of the numbers (`tools/ci bench-trend`, artifact `bench-history`). The job summary compares tonight with last night and with the median of the previous seven nights and flags drift over 10%. It only reports; the PR gates above are what block regressions ([ci.md](ci.md#nightly-nightlyyml)).

## Competitor comparison

TDD §25 "Competitor comparison"; task R-13. Code: [`apps/benchmarks/compare`](../../apps/benchmarks/compare), part of the `benchmarks` package. The competitor versions are exact pins in [`apps/benchmarks/package.json`](../../apps/benchmarks/package.json), bumped deliberately and at least 3 days old for pnpm `minimumReleaseAge`: Web Awesome 3.15.0, Shoelace 2.20.1, Material Web 2.5.0. (TDD §25 put them in `compare/package.json`; a separate package could not share the build helpers with `apps/benchmarks`, because the TDD §4 dependency rules forbid depending on another app.)

The components are data in [`compare/src/components.ts`](../../apps/benchmarks/compare/src/components.ts): per library, the module that defines the element (component JS only), the tag, and the text or attributes of one instance (`{i}` is the instance number). Button, input and checkbox are in; add each new component when it lands (R-14 lists the full set). A library without an equivalent leaves its entry out.

`pnpm --filter benchmarks compare`:

- **Size:** esbuild bundles each entry on its own (minified ESM, `production` condition, Lit and every import included, theme CSS excluded for every library) and reports min, gzip (level 9) and brotli (quality 11).
- **Render:** Playwright's Chromium (or `PW_CHROMIUM_PATH`), a fresh page per sample, the bundle added with `page.addScriptTag`; the time from creating 1,000 instances to the frame after they are rendered and laid out. Median of `COMPARE_RUNS` (15 locally, 21 in CI); the samples rotate through all libraries so machine drift does not favour one.
- **heliumui vs base:** with `BENCH_BASE_DIR` (set by `quality-gates`), heliumui is also bundled from the base checkout. Brotli more than 1% larger, or a render median more than 5% slower that is also significant (one-sided Mann–Whitney U, p < 0.05), is a regression and fails the step, unless the PR has the `perf-regression-accepted` label (read live through the API, so add the label and re-run the job). Competitor numbers are report-only. In repeated runs of identical builds here the render median moved by up to 4.9% at 21 samples, which is why the median rule alone would be flaky.
- **Output:** `dist/compare.md` and `dist/compare.json`; the table goes to the job summary, and a later step posts or updates one PR comment (found by the `<!-- heliumui-compare -->` marker) with `GITHUB_TOKEN`. Only `quality-gates` gets `pull-requests: write`; fork PRs get the summary but no comment.

The `perf-regression-accepted` label also turns Tachometer failures into a report (same rule in TDD §25). Put the reason in the PR description.

### Findings so far

- **Checkbox, 2026-12-03.** The first run had Shoelace's checkbox rendering 1,000 instances faster than `ui-checkbox` (~106 vs ~126 ms). A trace split the time into script ~29 ms, style ~22 ms and layout ~44 ms (Shoelace: 28 / 17 / 16). The layout came from an SVG glyph in every box (hidden with `visibility`, still laid out), a CSS grid to stack glyph and box, and an `inline-flex` label inside a line box; the script from attribute writes for defaults (`size="md"`, `hint=""`, removing absent boolean attributes) and a second `setFormValue`. After the fix (glyph only when shown, flexbox, `useDefault` on reflected properties): ~74 ms, layout 12.5 ms. Lessons for new components: render glyphs only when visible, prefer flexbox to grid for small fixed layouts in components rendered in bulk, and give reflected properties with defaults `useDefault: true`.

