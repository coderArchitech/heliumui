# Spike S6: data grid model, in-house engine vs `@tanstack/table-core`

| | |
| --- | --- |
| Task | P0-10 (TDD §19, §28; open decision in §29) |
| Date | 2026-12-02 |
| Outcome | **Keep the in-house engine** (the TDD default). Recorded in [ADR-008](../adr/0008-in-house-data-grid-model-engine.md). |

## Question

TDD §19: the grid's state model (`GridModel`) delegates filtering, sorting and column layout to a swappable `GridEngine`. Should that engine be the minimal in-house one, or an adapter over `@tanstack/table-core`? Size, speed and feature fit decide, measured against one shared model test suite.

## Setup

- **Shared contract:** `packages/components/src/data-grid/model/engine.contract.test.ts` exports `describeGridEngine(name, engine)`: 26 behaviour tests for sorting (cycle, locale collation, booleans/accessors, multi-sort, unsortable columns, `sortFn`), filtering (text/number/date/set, AND, `filterFn`, filter-then-sort), selection, pagination and the viewport window, column order/visibility/pinning/widths, memoisation, and a 100,000-row pipeline run. The file runs it for `inHouseEngine`.
- **In-house engine:** `filter.ts`, `sort.ts`, `columns.ts`, `values.ts` in the same folder (`inHouseEngine` in `pipeline.ts`).
- **TanStack engine:** an adapter implementing `GridEngine` over `@tanstack/table-core` **8.21.3** (latest v8), installed outside the repo for the spike. Source is in the [appendix](#appendix-tanstack-adapter). It reuses the in-house comparators and filter predicates so that only the engine differs.
- **Machine:** Node 22.23.5, Intel Xeon 2.30 GHz container, esbuild 0.25 (`--minify --format=esm`), `gzip -9`.

## Results

### Behaviour (shared contract)

Both engines pass all 26 contract tests (`pnpm exec vitest run --project=node packages/components/src/data-grid`, 2026-12-02). TanStack needed three workarounds to get there:

1. **Empty values last in both directions.** `sortUndefined: 'last'` only covers `undefined` (not `null`, `NaN` or invalid dates), and when *both* values are `undefined` it returns `1` instead of falling through to the next sort column (`getSortedRowModel.js`: `if (sortUndefined === 'last') return aUndefined ? 1 : -1`), which breaks multi-sort ties and makes the comparator inconsistent. The adapter turns `sortUndefined` off and pre-flips the empty result by the column's direction inside `sortingFn`, because TanStack negates the comparator for `desc`.
2. **Pinned column order.** TanStack orders pinned columns by the `columnPinning.left/right` arrays, not by `columnOrder`, and has no definition-level pinning. The adapter merges `ColumnDef.pinned` with `GridState.columnPinning` and sorts the pinning arrays by display order.
3. **Unknown columns and no-op filters.** Unknown column ids in `sorting`/`columnFilters` log errors in TanStack; a filter that matches everything still produces a new row array, which defeats the pipeline's identity memo. The adapter pre-filters both.

The rest of the model (selection with `{ mode: 'all', except }`, pagination with clamping, viewport windows, widths, server mode) lives in `GridModel` either way: TanStack's equivalents (row-selection maps keyed by loaded rows, its own pagination state) do not fit server mode, so the adapter would only ever replace the filter/sort/layout stage.

### Size (minified, gzip -9, `lit` external)

| Bundle | Minified | gzip |
| --- | --- | --- |
| In-house engine (`inHouseEngine`: filter, sort, columns, values) | 2.9 KB | **1.3 KB** |
| Whole in-house model (`createGridModel`: state, selection, pipeline, engine) | 12.4 KB | **4.5 KB** |
| TanStack adapter + `@tanstack/table-core` 8.21.3 | 56.0 KB | **15.2 KB** |

`table-core` v8 registers every feature (grouping, expanding, faceting, pinning, sizing, …) in `createTable`, so it does not tree-shake. 15.2 KB would use about 76% of the 20 KB `ui-data-grid` core budget (TDD §25) before the renderer, virtualiser and keyboard support.

### Speed (100,000 rows; age ≥ 50 leaves 50,000)

Native use of each library, one long-lived table/model, state changed between steps (median of 3 runs, ms):

| Step | In-house `GridModel` | TanStack table (native) |
| --- | --- | --- |
| Create model / build core row model | 0.2 | 790 |
| Filter 100k rows (number ≥ 50) | 15 | 82 |
| Sort 50k rows by age desc, name asc | 38 | 268 |
| Re-sort 50k rows by name | 25 | 116 |
| Heap after the run (rows alone ≈ 14 MB) | 23 MB | 631 MB (both runs in one process) |

Through the `GridEngine` adapter (a table per call) TanStack was slower still: 890 ms to filter 100k rows and 1.2 s to sort 50k. Twelve repetitions ran the process out of an 8 GB heap, because every call builds 100k `Row` objects with per-row closures.

The gap comes from TanStack's row model: one object per row with a values cache and feature methods, copied again (`{ ...row }`) on every sort. The in-house engine reads each sorted column's values once into a flat array and sorts an index array.

### Feature fit

| Need (TDD §19) | In-house | TanStack |
| --- | --- | --- |
| Sort, multi-sort, locale collation, empties last | Yes | Yes, with workaround 1 |
| Text/number/date/set filters, serialisable for servers | Yes (`FilterModel` is plain data) | Filter values are opaque; we would still own the predicates |
| Server mode (`getRows`, abort, `{ mode: 'all', except }` selection) | Yes (`server.ts`) | Manual mode only; selection is per loaded row |
| Memoised stages, identity kept when a stage is a no-op | Yes | Memoised internally, but new arrays per row model |
| Column order, visibility, pinning from definition and state | Yes | Yes, with workaround 2 |
| Tree data, grouping, aggregation (P2) | To build | Built in (needs a different `GridEngine` shape: expanded row models) |
| Runtime dependencies (`lit` only, TDD §4 rule) | None | Adds a second runtime dependency |

## Recommendation

Keep the in-house engine, the TDD default. It passes the same contract, is about 12× smaller, 4–7× faster per pipeline stage on 100k rows (with no 0.8 s row-model build up front) and uses far less memory, and it keeps `lit` as the only runtime dependency. TanStack's real advantage is P2 tree data and grouping, which can be built as a lazily loaded feature module.

Revisit if:

- P2 tree data/grouping turns out to need more than about 4 KB gzip in-house; or
- `@tanstack/table-core` v9 (9.3.1, October 2026, tree-shakable features; not measured here: its API changed substantially and porting the adapter was out of scope) brings a sort/filter-only build under about 4 KB gzip and a flat row model. The `GridEngine` interface and the contract suite make that a one-file experiment.

## Reproducing

1. Install `@tanstack/table-core@8.21.3` in a scratch directory.
2. Save the appendix as `packages/components/src/data-grid/model/tanstack.spike.test.ts` with the import pointed at the scratch install, and run `pnpm exec vitest run --project=node packages/components/src/data-grid`.
3. Sizes: bundle `inHouseEngine`, `createGridModel` and `tanstackEngine` with `esbuild --bundle --minify --format=esm --external:lit`, then `gzip -9c | wc -c`.
4. Speed: build 100,000 rows from the contract's `people` (`age: (i * 7919) % 100`), then time the steps in the table above with `performance.now()`.

Do not commit the adapter: it would add `@tanstack/table-core` as a dependency.

## Appendix: TanStack adapter

```ts
// tanstack.spike.test.ts - S6 adapter, kept here for reference only (not in the repo).
import {
  createTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type ColumnDef as TColumnDef,
  type TableState,
} from '@tanstack/table-core';
import { describeGridEngine } from './engine.contract.test.js';
import { compileFilter } from './filter.js';
import type { GridEngine } from './pipeline.js';
import type { ColumnDef, ColumnFilter, FilterModel, SortModel } from './types.js';
import { compareValues, getCellValue, getCollator, isEmpty } from './values.js';

const predicates = new WeakMap<ColumnFilter, (v: unknown) => boolean>();

function run<Row>(
  rows: readonly Row[],
  columns: readonly ColumnDef<Row>[],
  state: Partial<TableState>,
  sortDesc: Record<string, boolean>,
  locale: string | undefined,
  withFilter: boolean,
  withSort: boolean,
) {
  const collator = getCollator(locale);
  const tColumns: TColumnDef<Row, unknown>[] = columns.map((c) => ({
    id: c.id,
    accessorFn: (row: Row) => getCellValue(row, c),
    enableSorting: c.sortable !== false,
    sortUndefined: false,
    // TanStack flips the result for desc; empties must stay last, so pre-flip them.
    sortingFn: (a, b, id) => {
      const va = a.getValue(id);
      const vb = b.getValue(id);
      const ea = isEmpty(va);
      const eb = isEmpty(vb);
      if (ea || eb) {
        if (ea && eb) return 0;
        return (ea ? 1 : -1) * (sortDesc[id] ? -1 : 1);
      }
      return c.sortFn ? c.sortFn(va, vb, a.original, b.original) : compareValues(va, vb, collator);
    },
    filterFn: (row, id, filter: ColumnFilter) => {
      const value = row.getValue(id);
      if (c.filterFn) return c.filterFn(value, filter, row.original);
      let p = predicates.get(filter);
      if (!p) predicates.set(filter, (p = compileFilter(filter, locale)));
      return p(value);
    },
  }));
  const fullState = {
    columnFilters: [],
    sorting: [],
    columnOrder: [],
    columnVisibility: {},
    columnPinning: { left: [], right: [] },
    ...state,
  } as TableState;
  const table = createTable<Row>({
    data: rows as Row[],
    columns: tColumns,
    state: fullState,
    onStateChange: () => {},
    renderFallbackValue: null,
    getCoreRowModel: getCoreRowModel(),
    ...(withFilter ? { getFilteredRowModel: getFilteredRowModel() } : {}),
    ...(withSort ? { getSortedRowModel: getSortedRowModel(), manualFiltering: true } : {}),
  });
  return table;
}

export const tanstackEngine: GridEngine = {
  filterRows(rows, columns, filters: FilterModel, locale) {
    const known = new Set(columns.map((c) => c.id));
    const active = filters.filter((f) => {
      if (!known.has(f.id)) return false;
      const c = columns.find((col) => col.id === f.id)!;
      // Spike shortcut: drop filters that compile to the no-op predicate, so the input array is returned as-is.
      return c.filterFn || compileFilter(f, locale).toString() !== '() => true';
    });
    if (active.length === 0) return rows;
    const table = run(rows, columns, { columnFilters: active.map((f) => ({ id: f.id, value: f })) }, {}, locale, true, false);
    return table.getFilteredRowModel().rows.map((r) => r.original);
  },
  sortRows(rows, columns, sort: SortModel, locale) {
    const byId = new Map(columns.map((c) => [c.id, c]));
    const active = sort.filter((s) => byId.get(s.id) && byId.get(s.id)!.sortable !== false);
    if (active.length === 0 || rows.length < 2) return rows;
    const desc = Object.fromEntries(active.map((s) => [s.id, s.direction === 'desc']));
    const table = run(rows, columns, { sorting: active.map((s) => ({ id: s.id, desc: s.direction === 'desc' })) }, desc, locale, false, true);
    return table.getSortedRowModel().rows.map((r) => r.original);
  },
  layoutColumns(columns, state) {
    const left: string[] = [];
    const right: string[] = [];
    for (const c of columns) {
      const pin = c.id in state.columnPinning ? state.columnPinning[c.id] : c.pinned;
      if (pin === 'start') left.push(c.id);
      else if (pin === 'end') right.push(c.id);
    }
    // TanStack orders pinned columns by the pinning arrays, not columnOrder: sort them.
    const known = new Set(columns.map((c) => c.id));
    const order = [...new Set(state.columnOrder.filter((id) => known.has(id))), ...columns.map((c) => c.id)];
    const uniq = [...new Set(order)];
    const rank = (id: string) => uniq.indexOf(id);
    left.sort((a, b) => rank(a) - rank(b));
    right.sort((a, b) => rank(a) - rank(b));
    const table = run([], columns, {
      columnOrder: uniq,
      columnVisibility: state.columnVisibility as Record<string, boolean>,
      columnPinning: { left, right },
    }, {}, undefined, false, false);
    const byId = new Map(columns.map((c) => [c.id, c]));
    const map = (cols: { id: string }[]) => cols.map((c) => byId.get(c.id)!);
    const start = map(table.getLeftVisibleLeafColumns());
    const center = map(table.getCenterVisibleLeafColumns());
    const end = map(table.getRightVisibleLeafColumns());
    return { start, center, end, all: [...start, ...center, ...end] };
  },
};

describeGridEngine('@tanstack/table-core 8.21.3', tanstackEngine);
```
