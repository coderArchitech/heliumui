/**
 * The render benchmarks (TDD §25 "Render benchmarks"), as data. `scripts/build.ts` bundles one
 * page per benchmark and implementation (`pr`, `main`); `scripts/bench.ts` runs them with
 * Tachometer and applies the rules. A benchmark whose components are not built yet is skipped
 * with its `skip` reason, so it switches on by itself once the component lands.
 */
export interface Rule {
  /** Fail when the PR is more than this many percent slower than `main` (Tachometer's 95% CI). */
  maxRegressionPct?: number;
  /** Absolute budget for the median, in ms. Report-only until R-10 makes every budget green. */
  budgetMs?: number;
  /** No long task over this many ms (read from the `<name>:longest-task` measure). */
  maxLongTaskMs?: number;
  /** Time to first paint of an opened panel, in ms. Report-only until R-10. */
  firstPaintMs?: number;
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
    rule: { maxRegressionPct: 5, budgetMs: 30 },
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
      'Open a `ui-select` with 10,000 options (virtualised) to the first paint of the panel',
    components: ['select'],
    page: 'select-open-10k.ts',
    kind: 'tachometer',
    rule: { maxRegressionPct: 5, firstPaintMs: 50 },
    skip: 'needs `ui-select` (P1-20)',
  },
  {
    name: 'dialog-cycle-100',
    measures: 'Open and close 100 `ui-dialog`',
    components: ['dialog'],
    page: 'dialog-cycle-100.ts',
    kind: 'tachometer',
    rule: { maxRegressionPct: 5 },
    skip: 'needs `ui-dialog` (P1-24)',
  },
  {
    name: 'grid-100k-scroll',
    measures: 'Scroll a 100,000 × 20 `ui-data-grid` for 5 s (Playwright trace, `pnpm grid-scroll`)',
    components: ['data-grid'],
    kind: 'trace',
    rule: {},
    skip: 'needs the `ui-data-grid` renderer (P2-02)',
  },
];
