/**
 * The render benchmarks (TDD §25 "Render benchmarks"), as data. `scripts/build.ts` bundles one
 * page per benchmark and implementation (`pr`, `main`); `scripts/bench.ts` runs them with
 * Tachometer and applies the rules. A benchmark whose components are not built yet is skipped
 * with its `skip` reason, so it switches on by itself once the component lands.
 */
export interface Rule {
  /** Fail when the PR is more than this many percent slower than `main` (Tachometer's 95% CI). */
  maxRegressionPct?: number;
  /** Absolute budget for the time, in ms: fails when the whole 95% CI of the mean is over it. */
  budgetMs?: number;
  /** No long task over this many ms (read from the `<name>:longest-task` measure). */
  maxLongTaskMs?: number;
  /** Time to first paint of an opened panel, in ms; applied like `budgetMs`. */
  firstPaintMs?: number;
  /**
   * Why the absolute budget only reports and does not fail. Set only for a budget that awaits a
   * product decision (R-10, docs/contributing/benchmarks.md), never to get a PR through.
   */
  budgetReportOnly?: string;
}

export interface Benchmark {
  name: string;
  /** What the number means, for the report. */
  measures: string;
  /** Component directories (`@heliumui/ui/<dir>`) the page loads. */
  components: string[];
  /** Page module in `src/pages/`; `tachometer` benchmarks only. */
  page?: string;
  /** `tachometer` (PR vs main, same browser) or `trace` (Playwright, `scripts/grid-scroll.ts`). */
  kind: 'tachometer' | 'trace';
  /** Extra performance measures the page records next to `name` (each is compared too). */
  extraMeasures?: string[];
  rule: Rule;
  /** Why it does not run yet; it runs anyway once every component in `components` is built. */
  skip?: string;
}

export const BENCHMARKS: Benchmark[] = [
  {
    name: 'render-1000-buttons',
    measures: 'Define, render and paint 1,000 `ui-button`',
    components: ['button'],
    page: 'render-1000-buttons.ts',
    kind: 'tachometer',
    rule: {
      maxRegressionPct: 5,
      budgetMs: 30,
      budgetReportOnly:
        'not met by any shadow-DOM component in the R-10 measurements (1,000 native buttons take ~23 ms); report-only until measured on reference hardware (R-10 sign-off, 2026-12-16)',
    },
  },
  {
    name: 'form-200-fields',
    measures: 'Upgrade and first render of a form with 100 `ui-input` and 100 `ui-checkbox`',
    components: ['input', 'checkbox'],
    page: 'form-200-fields.ts',
    kind: 'tachometer',
    extraMeasures: ['form-200-fields:longest-task'],
    rule: { maxRegressionPct: 5, maxLongTaskMs: 50 },
  },
  {
    name: 'select-open-10k',
    measures:
      'Open a `ui-combobox` with 10,000 options (virtualised) to the first paint of the panel',
    components: ['combobox'],
    page: 'select-open-10k.ts',
    kind: 'tachometer',
    rule: { maxRegressionPct: 5, firstPaintMs: 50 },
  },
  {
    name: 'dialog-cycle-100',
    measures: 'Open and close 100 `ui-dialog`',
    components: ['dialog'],
    page: 'dialog-cycle-100.ts',
    kind: 'tachometer',
    rule: { maxRegressionPct: 5 },
  },
  {
    name: 'grid-100k-scroll',
    measures: 'Scroll a 100,000 × 20 `ui-data-grid` for 5 s (Playwright trace, `pnpm grid-scroll`)',
    components: ['data-grid'],
    kind: 'trace',
    rule: {},
  },
];
