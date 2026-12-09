/**
 * `GridModel`: the framework-free state model of `<ui-data-grid>` (TDD §19). It owns the
 * immutable {@link GridState}, runs the memoised client pipeline (or the server row source) and
 * exposes what the renderer needs: column layout, row count, rows by index and the window.
 *
 * The model never dispatches DOM events. Listeners added with {@link GridModel.subscribe} run
 * after every change, whether it came from user input or from code; the renderer decides which
 * changes are user interaction and fires `ui-sort-change` and friends for those only.
 *
 * @module
 */
import { columnWidth, moveColumn } from './columns.js';
import {
  clampRange,
  createRowPipeline,
  inHouseEngine,
  pageRange,
  type GridEngine,
  type PageSlice,
  type RowPipeline,
  type RowWindow,
} from './pipeline.js';
import { NO_SELECTION, isKeySelected, selectKey, selectedCount } from './selection.js';
import { ServerRowSource, type ServerStatus } from './server.js';
import { nextSortModel } from './sort.js';
import type {
  ColumnDef,
  ColumnFilter,
  ColumnLayout,
  FilterModel,
  GridState,
  PaginationState,
  RowRange,
  SelectionMode,
  ServerDataSource,
  SortModel,
} from './types.js';

/** Options for {@link createGridModel}. */
export interface GridModelOptions<Row> {
  columns: readonly ColumnDef<Row>[];
  /** Client mode: all rows. Ignored when `dataSource` is set. */
  rows?: readonly Row[];
  /** Server mode: rows come from `dataSource.getRows()` (TDD §19). */
  dataSource?: ServerDataSource<Row>;
  /**
   * Stable row key used by selection. Default: a key per row object (by identity), so selection
   * survives sorting and `setRows` with the same objects. Set it in server mode, where each
   * response holds new objects.
   */
  rowKey?: (row: Row) => string;
  /** Default `none`. */
  selection?: SelectionMode;
  /** Merged over the default state. */
  initialState?: Partial<GridState>;
  /** Locale for sorting and text filters. Default: the runtime's locale. */
  locale?: string;
  /** Filter/sort/layout engine. Default {@link inHouseEngine}. */
  engine?: GridEngine;
  /** Go back to the first page when the sort or filters change. Default `true`. */
  autoResetPage?: boolean;
  /** Server mode: request debounce in milliseconds. Default 100. */
  debounce?: number;
}

/** Header checkbox state for "select all". */
export type SelectAllState = 'none' | 'some' | 'all';

/** Listener added with {@link GridModel.subscribe}. */
export type GridListener<Row> = (model: GridModel<Row>) => void;

/** State patch, or a function from the current state to a patch. */
export type GridStateUpdate = Partial<GridState> | ((state: GridState) => Partial<GridState>);

const EMPTY: readonly never[] = Object.freeze([]);
const EMPTY_RECORD = Object.freeze({});

/** Default state, with `partial` merged over it. The result is frozen. */
export function createGridState(partial: Partial<GridState> = {}): GridState {
  return Object.freeze({
    sort: EMPTY,
    filters: EMPTY,
    selection: NO_SELECTION,
    pagination: null,
    viewport: null,
    columnOrder: EMPTY,
    columnVisibility: EMPTY_RECORD,
    columnPinning: EMPTY_RECORD,
    columnWidths: EMPTY_RECORD,
    ...partial,
  });
}

let autoKeyCounter = 0;
const autoKeys = new WeakMap<object, string>();

/** Default `rowKey`: a stable key per row object; primitives use their string form. */
export function autoKey(row: unknown): string {
  if (typeof row !== 'object' || row === null) return String(row);
  let key = autoKeys.get(row);
  if (key === undefined) {
    key = `r${++autoKeyCounter}`;
    autoKeys.set(row, key);
  }
  return key;
}

/** Creates a grid model in client mode (`rows`) or server mode (`dataSource`). */
export function createGridModel<Row>(options: GridModelOptions<Row>): GridModel<Row> {
  return new GridModel(options);
}

/** See the module documentation. Create with {@link createGridModel}. */
export class GridModel<Row> {
  /** `client` runs the pipeline over `rows`; `server` reads from `dataSource`. */
  readonly mode: 'client' | 'server';
  #selectionMode: SelectionMode;
  readonly #rowKey: (row: Row) => string;
  readonly #autoResetPage: boolean;
  readonly #pipeline: RowPipeline<Row>;
  readonly #server: ServerRowSource<Row> | undefined;
  readonly #listeners = new Set<GridListener<Row>>();
  #columns: readonly ColumnDef<Row>[];
  #byId: Map<string, ColumnDef<Row>>;
  #rows: readonly Row[];
  #state: GridState;
  #serverRange: RowRange | null = null;
  #selectAll:
    { rows: readonly Row[]; selection: GridState['selection']; result: SelectAllState } | undefined;

  constructor(options: GridModelOptions<Row>) {
    this.mode = options.dataSource ? 'server' : 'client';
    this.#selectionMode = options.selection ?? 'none';
    this.#rowKey = options.rowKey ?? autoKey;
    this.#autoResetPage = options.autoResetPage ?? true;
    this.#pipeline = createRowPipeline(options.engine ?? inHouseEngine, options.locale);
    this.#columns = options.columns;
    this.#byId = new Map(options.columns.map((c) => [c.id, c]));
    this.#rows = options.rows ?? EMPTY;
    this.#state = createGridState(options.initialState);
    if (options.dataSource) {
      this.#server = new ServerRowSource(options.dataSource, {
        debounce: options.debounce,
        onChange: () => this.#notify(),
      });
      this.#syncServer();
    }
  }

  // ---------------------------------------------------------------- state

  /** Current state. Frozen; replaced (never mutated) on every change. */
  getState(): GridState {
    return this.#state;
  }

  /**
   * Merges a patch into the state. Does nothing when every patched entry keeps its identity.
   * With `autoResetPage`, a new `sort` or `filters` sends pagination back to page 0 unless the
   * patch sets `pagination` too.
   */
  setState(update: GridStateUpdate): void {
    const patch = typeof update === 'function' ? update(this.#state) : update;
    const prev = this.#state;
    const keys = Object.keys(patch) as (keyof GridState)[];
    if (keys.every((k) => Object.is(patch[k], prev[k]))) return;
    let next: GridState = { ...prev, ...patch };
    if (
      this.#autoResetPage &&
      next.pagination &&
      next.pagination.pageIndex !== 0 &&
      !('pagination' in patch) &&
      (next.sort !== prev.sort || next.filters !== prev.filters)
    ) {
      next = { ...next, pagination: { ...next.pagination, pageIndex: 0 } };
    }
    this.#state = Object.freeze(next);
    this.#syncServer();
    this.#notify();
  }

  /** Calls `listener` after every state or data change. Returns an unsubscribe function. */
  subscribe(listener: GridListener<Row>): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  // ---------------------------------------------------------------- data

  /** Column definitions as given. */
  getColumns(): readonly ColumnDef<Row>[] {
    return this.#columns;
  }

  /** Column by id. */
  getColumn(id: string): ColumnDef<Row> | undefined {
    return this.#byId.get(id);
  }

  /** Replaces the column definitions. */
  setColumns(columns: readonly ColumnDef<Row>[]): void {
    if (columns === this.#columns) return;
    this.#columns = columns;
    this.#byId = new Map(columns.map((c) => [c.id, c]));
    this.#notify();
  }

  /** Source rows (client mode). */
  getRows(): readonly Row[] {
    return this.#rows;
  }

  /** Replaces the source rows (client mode). Pass a new array; the pipeline compares identity. */
  setRows(rows: readonly Row[]): void {
    if (rows === this.#rows) return;
    this.#rows = rows;
    this.#notify();
  }

  /** Key of `row`, from the `rowKey` option. */
  getRowKey(row: Row): string {
    return this.#rowKey(row);
  }

  // ---------------------------------------------------------------- pipeline

  /** Filter stage output (client mode). */
  getFilteredRows(): readonly Row[] {
    return this.#pipeline.filter(this.#rows, this.#columns, this.#state.filters);
  }

  /** Filter and sort output: every row in the result, across all pages (client mode). */
  getSortedRows(): readonly Row[] {
    return this.#pipeline.sort(this.getFilteredRows(), this.#columns, this.#state.sort);
  }

  /** Rows in the result: the client pipeline's length, or the server's `total`. */
  getTotalRowCount(): number {
    return this.#server ? this.#server.status.total : this.getSortedRows().length;
  }

  /** Current page. In server mode `rows` holds `undefined` for rows still loading. */
  getPage(): PageSlice<Row | undefined> {
    if (!this.#server) return this.#pipeline.page(this.getSortedRows(), this.#state.pagination);
    const { start, end, pageIndex, pageCount } = pageRange(
      this.#server.status.total,
      this.#state.pagination,
    );
    const rows: (Row | undefined)[] = [];
    for (let i = start; i < end; i++) rows.push(this.#server.getRow(i));
    return { rows, start, pageIndex, pageCount };
  }

  /** Number of pages (1 without pagination). */
  getPageCount(): number {
    return pageRange(this.getTotalRowCount(), this.#state.pagination).pageCount;
  }

  /** Rows the renderer scrolls through: the page size, or every row without pagination. */
  getRowCount(): number {
    const { start, end } = pageRange(this.getTotalRowCount(), this.#state.pagination);
    return end - start;
  }

  /** Row at `index` within the current page, or `undefined` (out of range or still loading). */
  getRow(index: number): Row | undefined {
    const { start, end } = pageRange(this.getTotalRowCount(), this.#state.pagination);
    if (index < 0 || start + index >= end) return undefined;
    return this.#server ? this.#server.getRow(start + index) : this.getSortedRows()[start + index];
  }

  /** Rows inside `state.viewport` (the whole page when it is `null`). */
  getWindow(): RowWindow<Row> {
    if (!this.#server) {
      return this.#pipeline.window(this.getPage() as PageSlice<Row>, this.#state.viewport);
    }
    const { start, end } = clampRange(this.#state.viewport, this.getRowCount());
    const rows: (Row | undefined)[] = [];
    for (let i = start; i < end; i++) rows.push(this.getRow(i));
    return { start, end, rows };
  }

  /** Visible columns split by pinning, in display order. */
  getColumnLayout(): ColumnLayout<Row> {
    const s = this.#state;
    return this.#pipeline.layout(this.#columns, s.columnOrder, s.columnVisibility, s.columnPinning);
  }

  /** Width of column `id` in pixels, clamped to its `minWidth`/`maxWidth`. */
  getColumnWidth(id: string): number | undefined {
    const column = this.#byId.get(id);
    return column && columnWidth(column, this.#state.columnWidths);
  }

  // ---------------------------------------------------------------- sorting and filtering

  /** Header activation: cycles the column's sort (see `nextSortModel`). `multi` adds to it. */
  toggleSort(id: string, multi = false): void {
    this.setSort(nextSortModel(this.#state.sort, this.#byId.get(id), multi));
  }

  /** Replaces the sort model. */
  setSort(sort: SortModel): void {
    this.setState({ sort });
  }

  /** Adds or replaces the filter for `filter.id`. */
  setFilter(filter: ColumnFilter): void {
    this.setState(({ filters }) => ({
      filters: [...filters.filter((f) => f.id !== filter.id), filter],
    }));
  }

  /** Removes the filter on column `id`, if any. */
  removeFilter(id: string): void {
    const filters = this.#state.filters;
    if (filters.some((f) => f.id === id))
      this.setState({ filters: filters.filter((f) => f.id !== id) });
  }

  /** Replaces the filter model. */
  setFilters(filters: FilterModel): void {
    this.setState({ filters });
  }

  // ---------------------------------------------------------------- selection

  /** Selection behaviour: `none`, `single` or `multiple`. */
  get selectionMode(): SelectionMode {
    return this.#selectionMode;
  }

  /**
   * Changes the selection behaviour. `none` clears the selection; `single` keeps at most the
   * first selected key (client mode, in result order).
   */
  setSelectionMode(mode: SelectionMode): void {
    if (mode === this.#selectionMode) return;
    this.#selectionMode = mode;
    const { selection } = this.#state;
    if (mode === 'none') this.clearSelection();
    else if (mode === 'single' && selectedCount(selection, this.getTotalRowCount()) > 1) {
      const first = this.#server ? undefined : this.getSelectedRows()[0];
      this.setState({
        selection: first ? { mode: 'some', keys: new Set([this.#rowKey(first)]) } : NO_SELECTION,
      });
    } else this.#notify();
  }

  /** `true` when the row with `key` is selected. */
  isSelected(key: string): boolean {
    return isKeySelected(this.#state.selection, key);
  }

  /** Selects, deselects or (without `selected`) toggles a row, following `selectionMode`. */
  toggleRowSelected(key: string, selected?: boolean): void {
    this.setState({
      selection: selectKey(this.#state.selection, this.selectionMode, key, selected),
    });
  }

  /**
   * Selects every row in the result (`multiple` mode only). Client mode adds the keys of the
   * filtered rows; server mode stores `{ mode: 'all', except }` and needs no row data.
   */
  selectAll(): void {
    if (this.selectionMode !== 'multiple') return;
    if (this.#server) {
      this.setState({ selection: { mode: 'all', except: new Set() } });
      return;
    }
    const current = this.#state.selection;
    const keys = new Set(current.mode === 'some' ? current.keys : []);
    for (const row of this.getSortedRows()) keys.add(this.#rowKey(row));
    this.setState({ selection: { mode: 'some', keys } });
  }

  /** Clears the selection. */
  clearSelection(): void {
    this.setState({ selection: NO_SELECTION });
  }

  /** Selected row count. In server `all` mode: `total` minus the exceptions. */
  getSelectedCount(): number {
    return selectedCount(this.#state.selection, this.getTotalRowCount());
  }

  /** Selected rows among the filtered rows, in result order (client mode). */
  getSelectedRows(): readonly Row[] {
    const { selection } = this.#state;
    return this.getSortedRows().filter((row) => isKeySelected(selection, this.#rowKey(row)));
  }

  /** Header checkbox state over the rows in the result. */
  getSelectAllState(): SelectAllState {
    const { selection } = this.#state;
    if (this.#server) {
      if (selection.mode === 'all') return selection.except.size === 0 ? 'all' : 'some';
      return selection.keys.size === 0 ? 'none' : 'some';
    }
    const rows = this.getSortedRows();
    const cached = this.#selectAll;
    if (cached && cached.rows === rows && cached.selection === selection) return cached.result;
    let selected = 0;
    for (const row of rows) if (isKeySelected(selection, this.#rowKey(row))) selected++;
    const result = selected === 0 ? 'none' : selected === rows.length ? 'all' : 'some';
    this.#selectAll = { rows, selection, result };
    return result;
  }

  // ---------------------------------------------------------------- pagination and viewport

  /** Turns pagination on (`{ pageIndex, pageSize }`) or off (`null`). */
  setPagination(pagination: PaginationState | null): void {
    this.setState({ pagination });
  }

  /** Goes to page `pageIndex`, clamped to the existing pages. Needs pagination on. */
  setPageIndex(pageIndex: number): void {
    const p = this.#state.pagination;
    if (!p) return;
    const clamped = Math.min(Math.max(0, Math.floor(pageIndex)), this.getPageCount() - 1);
    if (clamped !== p.pageIndex) this.setPagination({ ...p, pageIndex: clamped });
  }

  /** Changes the page size, keeping the first row of the current page in view. */
  setPageSize(pageSize: number): void {
    const p = this.#state.pagination ?? { pageIndex: 0, pageSize };
    const size = Math.max(1, Math.floor(pageSize));
    const first = p.pageIndex * p.pageSize;
    this.setPagination({ pageIndex: Math.floor(first / size), pageSize: size });
  }

  /** The virtualiser reports the rendered window, as indexes within the page. */
  setViewport(viewport: RowRange | null): void {
    const v = this.#state.viewport;
    if (v && viewport && v.start === viewport.start && v.end === viewport.end) return;
    this.setState({ viewport });
  }

  // ---------------------------------------------------------------- columns

  /** Shows or hides a column. */
  setColumnVisible(id: string, visible: boolean): void {
    if ((this.#state.columnVisibility[id] !== false) === visible) return;
    this.setState(({ columnVisibility }) => ({
      columnVisibility: { ...columnVisibility, [id]: visible },
    }));
  }

  /** Pins a column to the start or end, or unpins it (`false`). */
  setColumnPinned(id: string, pinned: 'start' | 'end' | false): void {
    this.setState(({ columnPinning }) => ({ columnPinning: { ...columnPinning, [id]: pinned } }));
  }

  /** Moves a column to `toIndex` in the display order (hidden columns count). */
  moveColumn(id: string, toIndex: number): void {
    this.setState({ columnOrder: moveColumn(this.#columns, this.#state.columnOrder, id, toIndex) });
  }

  /** Sets a column's width (resize). Stored as given; clamped by {@link getColumnWidth}. */
  setColumnWidth(id: string, width: number): void {
    this.setState(({ columnWidths }) => ({ columnWidths: { ...columnWidths, [id]: width } }));
  }

  // ---------------------------------------------------------------- server mode

  /** Server mode loading state; `null` in client mode. */
  getServerStatus(): ServerStatus | null {
    return this.#server?.status ?? null;
  }

  /** Server mode: sends the current request again, for example after an error. */
  retry(): void {
    this.#server?.retry();
  }

  /** Aborts server requests and drops all listeners. */
  destroy(): void {
    this.#server?.destroy();
    this.#listeners.clear();
  }

  /**
   * Server mode: the range to load is the page, or the viewport plus one page (viewport length)
   * of overscan after it (TDD §19).
   */
  #syncServer(): void {
    const server = this.#server;
    if (!server) return;
    const { sort, filters, pagination, viewport } = this.#state;
    server.setQuery(sort, filters);
    let range: RowRange | null = null;
    if (pagination) {
      const size = Math.max(1, Math.floor(pagination.pageSize));
      const start = Math.max(0, Math.floor(pagination.pageIndex)) * size;
      const v = viewport ? clampRange(viewport, size) : { start: 0, end: size };
      range = { start: start + v.start, end: start + v.end };
    } else if (viewport) {
      const { start, end } = clampRange(viewport, Number.MAX_SAFE_INTEGER);
      range = { start, end: end + (end - start) };
    }
    const r = this.#serverRange;
    if (r === range || (r && range && r.start === range.start && r.end === range.end)) return;
    this.#serverRange = range;
    server.setRange(range);
  }

  #notify(): void {
    for (const listener of [...this.#listeners]) listener(this);
  }
}
