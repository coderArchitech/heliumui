/**
 * Public types of the data grid model (TDD §19). The model is framework-free: the Lit and DOM
 * types below are type-only imports and are erased from the emitted JavaScript.
 *
 * @module
 */
import type { TemplateResult } from 'lit';

/** Sort direction of one column. */
export type SortDirection = 'asc' | 'desc';

/** One entry of the sort model. The first entry is the primary sort. */
export interface SortItem {
  readonly id: string;
  readonly direction: SortDirection;
}

/** Ordered list of sorted columns (multi-sort when it has more than one entry). */
export type SortModel = readonly SortItem[];

/** Text filter: case-insensitive match on `String(value)`. An empty `value` matches every row. */
export interface TextFilter {
  readonly id: string;
  readonly type: 'text';
  readonly value: string;
  /** Default `contains`. */
  readonly op?: 'contains' | 'equals' | 'startsWith' | 'endsWith';
}

/** Number filter: inclusive bounds. Non-numeric cells never match when a bound is set. */
export interface NumberFilter {
  readonly id: string;
  readonly type: 'number';
  readonly min?: number;
  readonly max?: number;
}

/**
 * Date filter: inclusive bounds as ISO strings, epoch milliseconds or `Date`s. Cell values are
 * read the same way. Invalid dates never match when a bound is set.
 */
export interface DateFilter {
  readonly id: string;
  readonly type: 'date';
  readonly from?: string | number | Date;
  readonly to?: string | number | Date;
}

/** Set filter: the cell value must be one of `values` (SameValueZero). An empty list matches nothing. */
export interface SetFilter {
  readonly id: string;
  readonly type: 'set';
  readonly values: readonly unknown[];
}

/** A filter on one column. Serialisable, so it can be sent to a server data source as-is. */
export type ColumnFilter = TextFilter | NumberFilter | DateFilter | SetFilter;

/** Active column filters. A row is kept when it matches every entry (AND). */
export type FilterModel = readonly ColumnFilter[];

/**
 * Column definition (TDD §19). `field`, `accessor` or, when neither is given, `row[id]` supplies
 * the cell value that sorting, filtering and export read.
 */
export interface ColumnDef<Row> {
  /** Stable column id, used in every state entry. */
  id: string;
  /** Header text; also the CSV header. */
  header: string;
  /** Property of the row holding the value. */
  field?: keyof Row;
  /** Computes the value; wins over `field`. */
  accessor?: (row: Row) => unknown;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  /** Initial pinning; `GridState.columnPinning` overrides it. */
  pinned?: 'start' | 'end';
  /** Set to `false` to make the column unsortable. Default `true`. */
  sortable?: boolean;
  /** Filter kind offered for the column (loads the filtering feature on demand). */
  filter?: 'text' | 'number' | 'date' | 'set';
  align?: 'start' | 'end' | 'center';
  /** Plain-text formatter: the fast rendering path, also used by CSV export. */
  format?: (value: unknown, row: Row) => string;
  /** Lit template for the cell. */
  cell?: (row: Row) => TemplateResult;
  /** Framework bridge: mounts into the cell and returns a cleanup. */
  renderCell?: (cell: HTMLElement, row: Row) => (() => void) | void;
  editable?: boolean | ((row: Row) => boolean);
  /**
   * Custom comparator for the column's values (model extension, not in the TDD's abridged API).
   * Return negative, zero or positive for ascending order; the model flips it for `desc`.
   */
  sortFn?: (a: unknown, b: unknown, rowA: Row, rowB: Row) => number;
  /**
   * Custom filter predicate (model extension). Replaces the built-in predicate for this column.
   */
  filterFn?: (value: unknown, filter: ColumnFilter, row: Row) => boolean;
}

/**
 * Selection state. `some` lists selected keys; `all` means every row except `except`, so
 * "select all 2 million rows" in server mode needs no row data (TDD §19).
 */
export type SelectionState =
  | { readonly mode: 'some'; readonly keys: ReadonlySet<string> }
  | { readonly mode: 'all'; readonly except: ReadonlySet<string> };

/** Selection behaviour of the grid. */
export type SelectionMode = 'none' | 'single' | 'multiple';

/** Pagination: `pageIndex` is zero-based. */
export interface PaginationState {
  readonly pageIndex: number;
  readonly pageSize: number;
}

/** Half-open range `[start, end)` of row indexes within the current page (or all rows). */
export interface RowRange {
  readonly start: number;
  readonly end: number;
}

/**
 * The grid's immutable state. Every change produces a new object; unchanged entries keep their
 * identity, which is what the memoised pipeline stages compare.
 */
export interface GridState {
  readonly sort: SortModel;
  readonly filters: FilterModel;
  readonly selection: SelectionState;
  /** `null`: no pagination, the whole result is one scrollable page. */
  readonly pagination: PaginationState | null;
  /** Rendered window reported by the virtualiser; `null` until it reports one. */
  readonly viewport: RowRange | null;
  /** Column ids in display order; ids not listed follow in definition order. */
  readonly columnOrder: readonly string[];
  /** `false` hides a column. Missing ids are visible. */
  readonly columnVisibility: Readonly<Record<string, boolean>>;
  /** Overrides `ColumnDef.pinned`; `false` unpins a column pinned in its definition. */
  readonly columnPinning: Readonly<Record<string, 'start' | 'end' | false>>;
  /** Widths set by the user (resize). Clamped to `minWidth`/`maxWidth` when read. */
  readonly columnWidths: Readonly<Record<string, number>>;
}

/** Visible columns split by pinning, each part in display order. */
export interface ColumnLayout<Row> {
  readonly start: readonly ColumnDef<Row>[];
  readonly center: readonly ColumnDef<Row>[];
  readonly end: readonly ColumnDef<Row>[];
  /** `start`, `center` and `end` concatenated: the rendered column order. */
  readonly all: readonly ColumnDef<Row>[];
}

/** Request sent to a server data source (TDD §19). */
export interface ServerRowRequest {
  /** First row index, inclusive. */
  start: number;
  /** Last row index, exclusive. */
  end: number;
  sort: SortModel;
  filters: FilterModel;
  /** Aborted when the request is superseded or the model is destroyed. */
  signal: AbortSignal;
}

/** Server-side data source (TDD §19). `total` is the row count after filtering. */
export interface ServerDataSource<Row> {
  getRows(req: ServerRowRequest): Promise<{ rows: Row[]; total: number }>;
}
