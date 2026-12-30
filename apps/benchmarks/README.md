# benchmarks

Render benchmarks and the competitor comparison for `@heliumui/ui` (TDD §25). Private workspace package, not published.

- **Render benchmarks** (`src/`, `scripts/`): Tachometer runs each page from this checkout and from a base checkout side by side; CI fails a pull request whose benchmark is more than 5% slower than the base branch. Benchmarks: `render-1000-buttons`, `form-200-fields`; `select-open-10k`, `dialog-cycle-100` and `grid-100k-scroll` switch on when their components exist.
- **Competitor comparison** (`compare/`): bundle size (min, gzip, brotli) and the time to render 1,000 instances for heliumui, Web Awesome 3.15.0, Shoelace 2.20.1 and Material Web 2.5.0 (exact pins in `package.json`). CI posts the table on every pull request and fails on a heliumui regression against the base unless the PR has the `perf-regression-accepted` label: brotli more than 1% larger, or render more than 5% slower, judged on PR/base pairs measured back to back in each run (median ratio over +5% with its 95% confidence interval wholly above 0%; [method](../../docs/contributing/benchmarks.md#competitor-comparison)). Current results are in the [root README](../../README.md#compared-with-other-web-component-libraries).

## Run

Build the components first: `pnpm turbo run build --filter=@heliumui/ui...`. Then, from the repository root:

| Command | What it does |
| --- | --- |
| `pnpm --filter benchmarks compare` | Competitor comparison; writes `compare/dist/compare.md` and `compare.json`. `COMPARE_RUNS` sets the sample count (default 15; 21 in CI), `COMPARE_GATE_RUNS` the count for the gated heliumui PR and base builds (default `COMPARE_RUNS`; 51 in CI), `COMPARE_ONLY` limits it to some components, `BENCH_BASE_DIR` points at a built base checkout |
| `pnpm --filter benchmarks smoke` | Quick Playwright check that every benchmark page works, with medians |
| `pnpm --filter benchmarks bench` | Tachometer run; needs `CHROMEDRIVER` and `CHROME_BIN` (matching major versions) |
| `pnpm --filter benchmarks grid-scroll` | Grid scroll trace (skipped until the grid renderer exists) |

`PW_CHROMIUM_PATH=/path/to/chromium` uses a local Chromium instead of Playwright's; `BENCH_BASE_DIR=<other built checkout>` adds the comparison against a base. Method, rules and findings: [docs/contributing/benchmarks.md](../../docs/contributing/benchmarks.md).
