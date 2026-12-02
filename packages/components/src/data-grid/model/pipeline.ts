/**
 * The client-side row pipeline (TDD §19): source → filter → sort → page → window. Each stage is
 * memoised on the identity of its inputs, so changing selection, the viewport or the page never
 * re-filters or re-sorts, and changing the sort never re-filters.
 *
 * The filter, sort and column-layout work is done by a swappable {@link GridEngine}, which is
 * how spike S6 compared the in-house engine with `@tanstack/table-core` behind one interface.
 *
 * @module
 */
import { layoutColumns } from './columns.js';
import { filterRows } from './filter.js';
import { sortRows } from './sort.js';
import type {
  ColumnDef,
  ColumnLayout,
  FilterModel,
  GridState,
  PaginationState,
  RowRange,
  SortModel,
} from './types.js';

/**
 * The work the pipeline delegates. Implementations must be pure: the same inputs give an equal
 * result, and an input array may be returned as-is when a stage does nothing.
 */
export interface GridEngine {
  filterRows<Row>(
    rows: readonly Row[],
    columns: readonly ColumnDef<Row>[],
    filters: FilterModel,
    locale?: string,
  ): readonly Row[];
  sortRows<Row>(
    rows: readonly Row[],
    columns: readonly ColumnDef<Row>[],
    sort: SortModel,
    locale?: string,
  ): readonly Row[];
  layoutColumns<Row>(
    columns: readonly ColumnDef<Row>[],
    state: Pick<GridState, 'columnOrder' | 'columnVisibility' | 'columnPinning'>,
  ): ColumnLayout<Row>;
}

/** The default, in-house engine (chosen by spike S6, see `docs/spikes/s6-data-grid-model.md`). */
export const inHouseEngine: GridEngine = { filterRows, sortRows, layoutColumns };

/**
 * Wraps `fn` so it recomputes only when an argument changes identity (`Object.is`). Keeps one
 * cached result, which is all a pipeline stage needs.
 */
export function memo<Args extends unknown[], Result>(
  fn: (...args: Args) => Result,
): (...args: Args) => Result {
  let lastArgs: Args | undefined;
  let lastResult!: Result;
  return (...args: Args) => {
    if (lastArgs && args.every((arg, i) => Object.is(arg, lastArgs![i]))) return lastResult;
    lastResult = fn(...args);
    lastArgs = args;
    return lastResult;
  };
}

/** One page of the processed rows. `start` is the absolute index of `rows[0]`. */
export interface PageSlice<Row> {
  readonly rows: readonly Row[];
  readonly start: number;
  /** Zero-based page index after clamping to the last page. */
  readonly pageIndex: number;
  /** At least 1, so an empty result still has one (empty) page. */
  readonly pageCount: number;
}

/** Rows inside the viewport. `start`/`end` are indexes within the page. */
export interface RowWindow<Row> {
  readonly start: number;
  readonly end: number;
  readonly rows: readonly (Row | undefined)[];
}

/** Computes the page slice for a result of `total` rows. */
export function pageRange(
  total: number,
  pagination: PaginationState | null,
): { start: number; end: number; pageIndex: number; pageCount: number } {
  if (!pagination) return { start: 0, end: total, pageIndex: 0, pageCount: 1 };
  const size = Math.max(1, Math.floor(pagination.pageSize));
  const pageCount = Math.max(1, Math.ceil(total / size));
  const pageIndex = Math.min(Math.max(0, Math.floor(pagination.pageIndex)), pageCount - 1);
  const start = pageIndex * size;
  return { start, end: Math.min(total, start + size), pageIndex, pageCount };
}

/** Clamps a viewport to `[0, count)`; a `null` viewport covers everything. */
export function clampRange(viewport: RowRange | null, count: number): RowRange {
  if (!viewport) return { start: 0, end: count };
  const start = Math.min(Math.max(0, Math.floor(viewport.start)), count);
  const end = Math.min(Math.max(start, Math.ceil(viewport.end)), count);
  return { start, end };
}

/** Memoised client-side pipeline stages. */
export interface RowPipeline<Row> {
  filter(
    rows: readonly Row[],
    columns: readonly ColumnDef<Row>[],
    filters: FilterModel,
  ): readonly Row[];
  sort(rows: readonly Row[], columns: readonly ColumnDef<Row>[], sort: SortModel): readonly Row[];
  page(rows: readonly Row[], pagination: PaginationState | null): PageSlice<Row>;
  window(page: PageSlice<Row>, viewport: RowRange | null): RowWindow<Row>;
  layout(
    columns: readonly ColumnDef<Row>[],
    order: GridState['columnOrder'],
    visibility: GridState['columnVisibility'],
    pinning: GridState['columnPinning'],
  ): ColumnLayout<Row>;
}

/** Creates the memoised stages over `engine`. One pipeline per model instance. */
export function createRowPipeline<Row>(
  engine: GridEngine = inHouseEngine,
  locale?: string,
): RowPipeline<Row> {
  return {
    filter: memo((rows, columns, filters) => engine.filterRows(rows, columns, filters, locale)),
    sort: memo((rows, columns, sort) => engine.sortRows(rows, columns, sort, locale)),
    page: memo((rows, pagination) => {
      const { start, end, pageIndex, pageCount } = pageRange(rows.length, pagination);
      const pageRows = start === 0 && end === rows.length ? rows : rows.slice(start, end);
      return { rows: pageRows, start, pageIndex, pageCount };
    }),
    window: memo((page, viewport) => {
      const { start, end } = clampRange(viewport, page.rows.length);
      return { start, end, rows: page.rows.slice(start, end) };
    }),
    layout: memo((columns, columnOrder, columnVisibility, columnPinning) =>
      engine.layoutColumns(columns, { columnOrder, columnVisibility, columnPinning }),
    ),
  };
}
