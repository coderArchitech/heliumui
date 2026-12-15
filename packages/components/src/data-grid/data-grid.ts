import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement, type KeyboardMap } from '@heliumui/core';
import { announce } from '@heliumui/core/announce';
import { HasSlotController } from '@heliumui/core/has-slot';
import { LocalizeController } from '@heliumui/core/localize';
import { ResizeController } from '@heliumui/core/resize';
import { MAX_SIZE, VirtualizerController, computeRange } from '@heliumui/core/virtualizer';

import styles from './data-grid.styles.js';
// Types only: feature modules are imported on demand.
import type * as ColumnMenu from './column-menu.js';
import type * as Editing from './editing.js';
import type { GridCsvOptions } from './model/csv.js';
import type * as Filtering from './filtering.js';
import type * as Reorder from './column-reorder.js';
import type * as Resize from './column-resize.js';
import {
  autoKey,
  columnWidth,
  columnWindow,
  createGridModel,
  moveColumnTo,
  getCellValue,
  nextSortModel,
  type ColumnDef,
  type ColumnFilter,
  type FilterModel,
  type GridModel,
  type GridState,
  type SelectionMode,
  type ServerDataSource,
  type SortDirection,
  type SortModel,
} from './model/index.js';

export type {
  ColumnDef,
  ColumnFilter,
  DateFilter,
  FilterModel,
  NumberFilter,
  SelectionMode,
  ServerDataSource,
  ServerRowRequest,
  SetFilter,
  SortDirection,
  SortItem,
  SortModel,
  TextFilter,
} from './model/types.js';

export type { CsvFormatter } from './model/csv.js';

/**
 * Options of `exportCsv()`: which columns and rows, the delimiter, the header, a byte order
 * mark, per-column formatters and the formula guard, plus `filename` to download the file.
 */
export interface DataGridCsvOptions<Row = DataGridRow> extends GridCsvOptions<Row> {
  /** Also download the CSV as a file with this name. */
  filename?: string;
}

/** A row of data: any object. */
export type DataGridRow = Record<string, unknown>;

/** `detail` of `ui-viewport-change`. */
export interface DataGridViewportChangeDetail {
  /** Index of the first row in view (in the sorted and filtered rows). */
  first: number;
  /** Index of the last row in view. */
  last: number;
}

/** `detail` of `ui-sort-change`. */
export interface DataGridSortChangeDetail {
  /** The new sort model. */
  sort: SortModel;
  /** The column the user sorted by. */
  column: string;
  /** Its new direction, or `null` when the user removed it from the sort. */
  direction: SortDirection | null;
}

/** `detail` of `ui-filter-change`. */
export interface DataGridFilterChangeDetail {
  /** The filters after the change. */
  filters: FilterModel;
  /** Id of the column whose filter changed. */
  column: string;
}

/** `detail` of `ui-column-resize`. */
export interface DataGridColumnResizeDetail {
  /** Id of the resized column. */
  column: string;
  /** Its new width in px. */
  width: number;
  /** Every width the user has set, by column id (the new `columnWidths`). */
  columnWidths: Record<string, number>;
}

/** `detail` of `ui-cell-edit-commit`. */
export interface DataGridCellEditCommitDetail<Row = DataGridRow> {
  /** The edited row. */
  row: Row;
  /** The row's key (`rowKey`). */
  key: string;
  /** Id of the edited column. */
  column: string;
  /** Index of the row in the sorted and filtered rows. */
  index: number;
  /** The value the user entered: a number (or `null` when emptied) when the old value was one, else text. */
  value: unknown;
  /** The value before the edit. */
  oldValue: unknown;
}

/** `detail` of `ui-column-move`. */
export interface DataGridColumnMoveDetail {
  /** Id of the moved or pinned column. */
  column: string;
  /** The column order after the change (the new `columnOrder`). */
  columnOrder: string[];
  /** The pinning after the change (the new `columnPinning`). */
  columnPinning: Record<string, 'start' | 'end' | false>;
}

/** `detail` of `ui-selection-change`. */
export interface DataGridSelectionChangeDetail {
  /** The keys of the selected rows after the change. */
  selected: string[];
}

/** `detail` of `ui-row-activate`. */
export interface DataGridRowActivateDetail<Row = DataGridRow> {
  /** The row's data. */
  row: Row;
  /** The row's key (`rowKey`). */
  key: string;
  /** Index of the row in the sorted and filtered rows. */
  index: number;
}

/**
 * Keyboard support (APG grid pattern): the grid is one tab stop; the arrow keys move between
 * cells, including the header row. ArrowLeft and ArrowRight swap in right-to-left text. A
 * cell holding a control (a sort button, a checkbox) focuses the control.
 */
export const dataGridKeyboard = [
  { keys: ['ArrowRight'], action: 'Focus the next cell in the row (previous in RTL)' },
  { keys: ['ArrowLeft'], action: 'Focus the previous cell in the row (next in RTL)' },
  { keys: ['ArrowDown'], action: 'Focus the cell below' },
  { keys: ['ArrowUp'], action: 'Focus the cell above' },
  { keys: ['Home'], action: 'Focus the first cell in the row' },
  { keys: ['End'], action: 'Focus the last cell in the row' },
  { keys: ['Control+Home'], action: 'Focus the first cell of the grid (the first header)' },
  { keys: ['Control+End'], action: 'Focus the last cell of the last row' },
  { keys: ['PageDown'], action: 'Move focus down by the rows in view' },
  { keys: ['PageUp'], action: 'Move focus up by the rows in view' },
  {
    keys: ['Enter'],
    action:
      'On a data cell: activate the row (`ui-row-activate`), or edit the cell when its column is `editable`. While editing a cell: commit the value. On a header: sort by the column. On a filter cell: edit the filter',
  },
  { keys: ['F2'], action: 'On an editable cell or a filter cell: edit it' },
  {
    keys: ['Escape'],
    action:
      'While editing a cell: cancel the edit. While editing a filter: back to the filter cell',
  },
  { keys: [' '], action: 'Select or deselect the row (`selection` single or multiple)' },
  { keys: ['Control+a'], action: 'Select every row (`selection="multiple"`)' },
  {
    keys: ['Alt+ArrowRight'],
    action: 'On a header (`resizable`): widen the column by 16 px (narrow it in RTL)',
  },
  {
    keys: ['Alt+ArrowLeft'],
    action: 'On a header (`resizable`): narrow the column by 16 px (widen it in RTL)',
  },
  {
    keys: ['Alt+Shift+ArrowRight'],
    action: 'On a header (`reorderable`): move the column one place right, within its pinned group',
  },
  {
    keys: ['Alt+Shift+ArrowLeft'],
    action: 'On a header (`reorderable`): move the column one place left, within its pinned group',
  },
  {
    keys: ['Alt+ArrowDown'],
    action:
      'On a header (`reorderable` or `resizable`): open the column menu (move, pin, resize). In the menu, ArrowDown, ArrowUp, Home and End move between items and Escape closes it',
  },
] as const satisfies KeyboardMap;

/** Feature modules (TDD §19), each imported on demand when the grid needs it. */
interface Features {
  editing: typeof Editing;
  filtering: typeof Filtering;
  resize: typeof Resize;
  reorder: typeof Reorder;
  menu: typeof ColumnMenu;
}

/** Column pinning by column id. */
type Pinning = Record<string, 'start' | 'end' | false>;

/** Narrowest width a user can resize a column to, unless its `minWidth` says otherwise. */
const MIN_WIDTH = 40;

/** A rendered column: a data column, or the selection column (no `def`). */
interface GridColumn<Row> {
  def?: ColumnDef<Row>;
  /** Zero-based position among all visible columns (`aria-colindex` − 1). */
  index: number;
  width: number;
  /** `start` or `end` pinned, and its offset from that edge in px. */
  pin?: 's' | 'e';
  offset: number;
  /** Position among the columns pinned to the same edge, for the sticky offset rules. */
  k: number;
}

/** Fallback row key: `row.id` when present, else one per row object. */
const defaultKey = (row: unknown) => {
  const id = (row as { id?: unknown } | null)?.id;
  return id == null ? autoKey(row) : String(id);
};

/**
 * A data grid for large data sets: rows and, above 30 columns, columns are virtualised, so
 * 100,000 rows scroll as smoothly as 100. Columns can be pinned to either edge, the header
 * stays in view, and row height follows the density tokens. Data comes from `columns` and
 * `rows`, or from a server through `dataSource`.
 *
 * @tag ui-data-grid
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size grid
 * @ssr client
 * @reserve display: block; block-size: var(--ui-data-grid-height, 24rem)
 * @slot label - A visible label. Use the `label` attribute for a name that is not shown.
 * @csspart label - The visible label. Not rendered without the `label` slot.
 * @csspart body - The scroll container, the element with `role="grid"`.
 * @csspart header - The header row group, sticky at the top.
 * @cssprop --ui-data-grid-height - Block size of the grid. Defaults to `24rem`.
 * @cssprop --ui-data-grid-header-bg - Header background. Defaults to `--ui-color-surface-sunken`.
 * @cssprop --ui-data-grid-row-selected-bg - Background of selected rows. Defaults to `--ui-color-selection-bg`.
 * @cssprop --ui-data-grid-row-selected-color - Text colour of selected rows. Defaults to `--ui-color-selection-fg`.
 * @fires {CustomEvent<DataGridFilterChangeDetail>} ui-filter-change - The user changed a filter in the filter row. Cancelable: `preventDefault()` keeps the current filters. Not fired when `filters` is set from code.
 * @fires {CustomEvent<DataGridSortChangeDetail>} ui-sort-change - The user sorted by a column (a header click, Enter or Space; Shift+click adds the column to the sort). Cancelable: `preventDefault()` keeps the current order. Not fired when `sort` is set from code.
 * @fires {CustomEvent<DataGridSelectionChangeDetail>} ui-selection-change - The user selected or cleared rows (a row's control, Space, Ctrl+A or "select all"). Cancelable: `preventDefault()` keeps the selection. Not fired when `selected` is set from code.
 * @fires {CustomEvent<DataGridRowActivateDetail>} ui-row-activate - The user pressed Enter on a data cell or double-clicked a row.
 * @fires {CustomEvent<DataGridColumnResizeDetail>} ui-column-resize - The user resized a column (a drag of its header's edge, or Alt+ArrowLeft or Alt+ArrowRight on the header). Cancelable: `preventDefault()` puts the width back. Not fired when `columnWidths` is set from code.
 * @fires {CustomEvent<DataGridCellEditCommitDetail>} ui-cell-edit-commit - The user committed an edited cell (Enter, or focus leaving the editor) with a changed value. Cancelable: `preventDefault()` keeps the old value. Otherwise the grid writes the value into the row (`row[field]`, else `row[id]`; not for a column with only an `accessor`).
 * @fires {CustomEvent<DataGridColumnMoveDetail>} ui-column-move - The user moved or pinned a column (a header drag, Alt+Shift+ArrowLeft or Alt+Shift+ArrowRight, or the column menu). Cancelable: `preventDefault()` keeps the columns where they are. Not fired when `columnOrder` or `columnPinning` is set from code.
 * @fires {CustomEvent<DataGridViewportChangeDetail>} ui-viewport-change - The rows in view changed because the grid scrolled (for analytics or prefetching). Not fired for the first render.
 */
export class UiDataGrid<Row = DataGridRow> extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    columns: { attribute: false },
    rows: { attribute: false },
    dataSource: { attribute: false },
    rowKey: { attribute: false },
    selected: { attribute: false },
    sort: { attribute: false },
    filters: { attribute: false },
    columnWidths: { attribute: false },
    columnOrder: { attribute: false },
    columnPinning: { attribute: false },
    label: { reflect: true, useDefault: true },
    resizable: { type: Boolean, reflect: true, useDefault: true },
    reorderable: { type: Boolean, reflect: true, useDefault: true },
    selection: { reflect: true, useDefault: true },
  };

  /** The columns (TDD §19 `ColumnDef`): `id`, `header`, `field` or `accessor`, `width`, `pinned`, `sortable`, `filter` (`text`, `number`, `date` or `set`), `align`, `format`, `cell`, `renderCell`. */
  columns: ColumnDef<Row>[] = [];

  /** The data, one object per row. */
  rows: Row[] = [];

  /**
   * Server mode: rows come from `dataSource.getRows({ start, end, sort, filters, signal })`,
   * which resolves to `{ rows, total }`. The grid asks for the rows in view plus one view more,
   * 100 ms after scrolling, sorting or filtering stops, and aborts requests it no longer needs.
   * Sorting and filtering are the server's job; `rows` is ignored. Set a new object to reload.
   */
  dataSource: ServerDataSource<Row> | undefined = undefined;

  /** The key of a row, for selection. Default: its `id` property, else one key per row object. */
  rowKey: ((row: Row) => string) | undefined = undefined;

  /** Accessible name of the grid, not shown. The `label` slot shows a visible one instead. */
  label = '';

  /** `single` adds a radio button to each row, `multiple` a checkbox and a "select all" checkbox. */
  selection: SelectionMode = 'none';

  /** The keys (`rowKey`) of the selected rows. */
  selected: string[] = [];

  /**
   * The sort: `[{ id, direction }]`, the first entry first. The grid sorts `rows` by it
   * (numbers by value, text with the page language). Every column sorts unless `sortable: false`.
   */
  sort: SortModel = [];

  /**
   * The filters: `[{ id, type, ... }]` (text, number, date or set; a row must match all).
   * A column with `filter` gets a control in the filter row below the header.
   */
  filters: FilterModel = [];

  /**
   * Lets the user resize columns: drag the edge of a header, or press Alt+ArrowLeft or
   * Alt+ArrowRight on it.
   */
  resizable = false;

  /**
   * Column widths set by the user, in px by column id. They win over the columns' `width` and
   * are clamped to `minWidth`/`maxWidth`. Keep it to restore a layout.
   */
  columnWidths: Record<string, number> = {};

  /**
   * Lets the user move and pin columns: drag a header within its pinned group, press
   * Alt+Shift+ArrowLeft or Alt+Shift+ArrowRight on it, or use its column menu (Alt+ArrowDown).
   */
  reorderable = false;

  /** Column ids in display order, as the user arranged them. Columns not listed follow in `columns` order. */
  columnOrder: string[] = [];

  /** Pinning set by the user, by column id: `start`, `end` or `false` (unpinned). Wins over the columns' `pinned`. */
  columnPinning: Pinning = {};

  readonly #slots = new HasSlotController(this, ['label']);
  readonly #localize = new LocalizeController(this);
  #model: GridModel<Row> = this.#createModel();
  /** A server-mode model destroyed on disconnect, to be created again on connect. */
  #stale = false;

  /**
   * A model in client mode, or in server mode over `dataSource`, starting from `state`. A
   * server-mode model renders again whenever rows or the loading state change.
   */
  #createModel(dataSource?: ServerDataSource<Row>, state?: GridState): GridModel<Row> {
    const model = createGridModel<Row>({
      columns: this.columns ?? [],
      rows: this.rows ?? [],
      dataSource,
      rowKey: (row) => (this.rowKey ?? defaultKey)(row),
      selection: this.selection ?? 'none',
      initialState: state && { ...state, viewport: null },
    });
    if (dataSource) model.subscribe(() => this.requestUpdate());
    return model;
  }

  /** The density's row height in px, measured from a probe element. */
  #rowHeight = 36;
  /** Header block size, measured. */
  #headHeight = 36;
  #viewportWidth = 0;
  #viewportHeight = 0;
  #scrollX = 0;
  #frame = 0;
  #scroller: HTMLElement | undefined;
  #first = -1;
  #last = -1;

  /** Header rows above the data: the header, and the filter row once filtering has loaded. */
  #headerRows = 1;
  /** Feature modules loaded so far. */
  readonly #f: Partial<Features> = {};
  readonly #loading = new Set<keyof Features>();
  /** Column of the filter cell being edited (its controls are tabbable), or -1. */
  #editing = -1;
  #announceTimer: ReturnType<typeof setTimeout> | undefined;
  /** Every visible column, in display order. */
  #cols: GridColumn<Row>[] = [];
  /** Rendered columns; `null` is a gap standing in for scrolled-out columns. */
  #rendered: (GridColumn<Row> | null)[] = [];
  #width = 0;
  /** Index of the first unpinned column and the inline offset of every unpinned column. */
  #centerFrom = 0;
  #centerOffsets: number[] = [];
  #pinStart = 0;
  #pinEnd = 0;
  #layoutCss = '';
  #lastCss = '';
  #sheet: CSSStyleSheet | undefined;
  /** Mounted `renderCell` bridges by mount element. */
  readonly #mounts = new Map<
    HTMLElement,
    { row: Row | undefined; def: ColumnDef<Row>; cleanup: (() => void) | void }
  >();

  /** The tabbable cell: grid row (0 is the header) and column index. */
  #focus = { r: 0, c: 0 };

  readonly #virtual = new VirtualizerController(this, {
    scroller: () => this.#body(),
    count: () => this.#model.getRowCount(),
    itemSize: () => this.#rowHeight,
  });

  constructor() {
    super();
    // The probe follows `--ui-row-height`, so a density change resizes it.
    new ResizeController(this, {
      target: () => this.renderRoot.querySelector('.probe'),
      callback: (entry) => {
        const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
        if (height && height !== this.#rowHeight) {
          this.#rowHeight = height;
          this.requestUpdate();
        }
      },
    });
    new ResizeController(this, {
      target: () => this.renderRoot.querySelector('.head'),
      callback: (entry) => {
        this.#headHeight = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
        this.#set(this.#body(), 'scroll-padding-block-start', this.#headHeight);
      },
    });
    new ResizeController(this, {
      target: () => this.#body(),
      callback: (entry) => {
        this.#viewportWidth = entry.contentRect.width;
        this.#viewportHeight = entry.contentRect.height;
        if (this.#cols.length > 30) this.requestUpdate();
      },
    });
  }

  #body() {
    return this.renderRoot.querySelector<HTMLElement>('[part="body"]');
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.#stale) {
      this.#stale = false;
      this.#model = this.#createModel(this.dataSource, this.#model.getState());
      this.requestUpdate();
    }
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    // Server mode: abort requests and timers; connecting again creates a new model.
    if (this.#model.mode === 'server') {
      this.#model.destroy();
      this.#stale = true;
    }
    this.#scroller?.removeEventListener('scroll', this.#onScroll);
    this.#scroller = undefined;
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    clearTimeout(this.#announceTimer);
    this.#menuCleanup?.();
    for (const { cleanup } of this.#mounts.values()) cleanup?.();
    this.#mounts.clear();
  }

  /** Scrolls row `index` (in the sorted and filtered rows) into view. */
  scrollToIndex(index: number, align: 'start' | 'nearest' = 'nearest'): void {
    this.#virtual.scrollToIndex(index, align);
  }

  /**
   * The grid's data as CSV (RFC 4180): by default every row in the result (sorted and filtered)
   * and the visible columns in display order, with a header row. Cells use the column's
   * `format`, and text that a spreadsheet would run as a formula is prefixed with `'`. The CSV
   * code loads on the first call. With `filename`, the file is also downloaded.
   *
   * @param options - `columns` (`visible` or `all`), `rows` (`all`, `page` or `selected`),
   *   `delimiter`, `header`, `bom`, `formatters`, `useColumnFormat`, `formulaGuard`, `filename`.
   */
  async exportCsv(options: DataGridCsvOptions<Row> = {}): Promise<string> {
    const { exportCsv, toCsv } = await import('./model/csv.js');
    const model = this.#model;
    let csv: string;
    if (this.dataSource && model.mode === 'server') {
      // Server mode holds only the rows in view: ask the data source for the whole result.
      const { rows } = await this.dataSource.getRows({
        start: 0,
        end: model.getTotalRowCount(),
        sort: this.sort,
        filters: this.filters,
        signal: new AbortController().signal,
      });
      const columns = options.columns === 'all' ? model.getColumns() : model.getColumnLayout().all;
      const chosen =
        options.rows === 'selected'
          ? rows.filter((row) => model.isSelected(model.getRowKey(row)))
          : rows;
      csv = toCsv(chosen, columns, options);
    } else csv = exportCsv(model, options);
    if (options.filename) {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      link.download = options.filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href));
    }
    return csv;
  }

  /**
   * Reads the scroll position in the scroll event, where layout is clean; the frame callback
   * then reads nothing, because by then the virtualiser's update may have changed the DOM.
   */
  #onScroll = () => {
    const body = this.#scroller!;
    this.#scrollTop = body.scrollTop;
    this.#scrollLeft = Math.abs(body.scrollLeft);
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#scrolled();
    });
  };

  #scrollTop = 0;
  #scrollLeft = 0;

  /** Once per frame after scrolling: the column window and `ui-viewport-change`. */
  #scrolled() {
    const x = this.#scrollLeft;
    if (x !== this.#scrollX) {
      this.#scrollX = x;
      if (this.#cols.length > 30) this.requestUpdate();
    }
    const count = this.#model.getRowCount();
    const { start, end } = computeRange({
      scrollTop: this.#scrollTop,
      viewport: Math.max(0, this.#viewportHeight - this.#headHeight),
      count,
      itemSize: this.#rowHeight,
      overscan: 0,
    });
    if (count && (start !== this.#first || end - 1 !== this.#last)) {
      this.#first = start;
      this.#last = end - 1;
      this.emit<DataGridViewportChangeDetail>('ui-viewport-change', {
        first: start,
        last: end - 1,
      });
    }
  }

  /** Brings the model in line with the properties set since the last update. */
  #sync(changed: PropertyValues) {
    if (changed.has('dataSource')) {
      // Client and server mode are different models; the state carries over.
      const old = this.#model;
      this.#model = this.#createModel(this.dataSource, old.getState());
      old.destroy();
    }
    const model = this.#model;
    if (changed.has('columns')) model.setColumns(this.columns);
    if (changed.has('rows')) model.setRows(this.rows);
    if (changed.has('sort')) model.setSort(this.sort);
    if (changed.has('filters')) model.setFilters(this.filters);
    if (changed.has('columnWidths')) model.setState({ columnWidths: this.columnWidths });
    if (changed.has('columnOrder')) model.setState({ columnOrder: this.columnOrder });
    if (changed.has('columnPinning')) model.setState({ columnPinning: this.columnPinning });
    this.#load(
      'filtering',
      this.columns.some((c) => c.filter),
      () => import('./filtering.js'),
    );
    this.#load('resize', this.resizable, () => import('./column-resize.js'));
    this.#load(
      'editing',
      this.columns.some((c) => c.editable),
      () => import('./editing.js'),
    );
    this.#load('reorder', this.reorderable, () => import('./column-reorder.js'));
    this.#load('menu', this.reorderable || this.resizable, () => import('./column-menu.js'));
    if (changed.has('selection')) model.setSelectionMode(this.selection);
    if (changed.has('selected') || changed.has('selection')) {
      const keys = this.selection === 'single' ? this.selected.slice(0, 1) : this.selected;
      model.setState({ selection: { mode: 'some', keys: new Set(keys) } });
    }
  }

  /** Imports a feature module the first time it is `needed`, then renders again. */
  #load<K extends keyof Features>(key: K, needed: boolean, load: () => Promise<Features[K]>) {
    if (!needed || this.#f[key] || this.#loading.has(key)) return;
    this.#loading.add(key);
    void load().then((m) => {
      this.#f[key] = m;
      this.requestUpdate();
    });
  }

  /**
   * Server mode: reports the rendered window to the model before rendering, so it requests the
   * rows in view (the window is computed in the virtualiser's `hostUpdate`, after `willUpdate`).
   */
  protected override update(changed: PropertyValues): void {
    if (this.#model.mode === 'server') {
      const { start, end } = this.#virtual.range;
      this.#model.setViewport(end > start ? { start, end } : null);
    }
    super.update(changed);
  }

  /** A cell had focus when the update started. */
  #hadFocus = false;

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const active = this.shadowRoot?.activeElement as HTMLElement | null | undefined;
    this.#hadFocus = !!active?.closest('[data-r]');
    this.#sync(changed);
    this.#layout();
  }

  /** Columns, their widths, pinning and the column window (no layout reads). */
  #layout() {
    const model = this.#model;
    const headerRows = this.#f.filtering && this.columns.some((c) => c.filter) ? 2 : 1;
    if (headerRows !== this.#headerRows) {
      if (this.#focus.r > 0)
        this.#focus = { ...this.#focus, r: this.#focus.r + headerRows - this.#headerRows };
      this.#headerRows = headerRows;
    }
    const layout = model.getColumnLayout();
    const cols: GridColumn<Row>[] = [];
    const add = (def: ColumnDef<Row> | undefined, width: number, pin?: 's' | 'e') =>
      cols.push({ def, index: cols.length, width, pin, offset: 0, k: 0 });
    if (this.selection !== 'none') add(undefined, Math.max(40, this.#rowHeight), 's');
    for (const def of layout.start) add(def, model.getColumnWidth(def.id)!, 's');
    const from = cols.length;
    for (const def of layout.center) add(def, model.getColumnWidth(def.id)!);
    const to = cols.length;
    for (const def of layout.end) add(def, model.getColumnWidth(def.id)!, 'e');

    let start = 0;
    cols.slice(0, from).forEach((col, k) => {
      col.offset = start;
      col.k = k;
      start += col.width;
    });
    let end = 0;
    cols
      .slice(to)
      .reverse()
      .forEach((col, k) => {
        col.offset = end;
        col.k = k;
        end += col.width;
      });
    const center = cols.slice(from, to);
    let x = 0;
    this.#centerFrom = from;
    this.#centerOffsets = center.map((col) => (x += col.width) - col.width);
    const win = columnWindow(
      center.map((c) => c.width),
      this.#scrollX,
      this.#viewportWidth - start - end,
    );
    const rendered: (GridColumn<Row> | null)[] = [...cols.slice(0, from)];
    if (win.before) rendered.push(null);
    rendered.push(...center.slice(win.start, win.end));
    if (win.after) rendered.push(null);
    rendered.push(...cols.slice(to));

    const tracks = rendered.map((col) => `${col ? col.width : 0}px`);
    if (win.before) tracks[from] = `${win.before}px`;
    if (win.after) tracks[tracks.length - (cols.length - to) - 1] = `${win.after}px`;
    this.#layoutCss =
      `.r{grid-template-columns:${tracks.join(' ')}}` +
      cols
        .filter((c) => c.pin)
        .map(
          (c) =>
            `[data-p${c.pin}="${c.k}"]{inset-inline-${c.pin === 's' ? 'start' : 'end'}:${c.offset}px}`,
        )
        .join('');
    this.#cols = cols;
    this.#rendered = rendered;
    this.#width = cols.reduce((sum, c) => sum + c.width, 0);
    this.#pinStart = start;
    this.#pinEnd = end;
    if (this.#focus.c >= cols.length)
      this.#focus = { ...this.#focus, c: Math.max(0, cols.length - 1) };
    const last = this.#headerRows + model.getRowCount() - 1;
    if (this.#focus.r > last) this.#focus = { ...this.#focus, r: last };
  }

  protected override firstUpdated(): void {
    this.#sheet = new CSSStyleSheet();
    const root = this.shadowRoot!;
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, this.#sheet];
  }

  protected override updated(): void {
    const body = this.#body()!;
    if (body !== this.#scroller) {
      body.addEventListener('scroll', this.#onScroll, { passive: true });
      this.#scroller = body;
    }
    // Sizes and offsets through the CSSOM (style attributes are blocked by a strict CSP), on
    // the elements that use them and only when they change: an inherited custom property on
    // the body would restyle every cell on every scroll step.
    const { size, offset, start } = this.#virtual.range;
    const q = (selector: string) => body.querySelector<HTMLElement>(selector);
    this.#set(q('.rows'), 'block-size', size);
    for (const row of body.querySelectorAll<HTMLElement>('.rows > .r')) {
      const index = Number(row.dataset.r) - this.#headerRows;
      this.#set(row, 'transform', offset + (index - start) * this.#rowHeight);
    }
    this.#set(q('.head'), 'inline-size', this.#width);
    this.#set(q('.rows'), 'inline-size', this.#width);
    this.#set(body, 'scroll-padding-inline-start', this.#pinStart);
    this.#set(body, 'scroll-padding-inline-end', this.#pinEnd);
    if (this.#sheet && this.#lastCss !== this.#layoutCss) {
      this.#sheet.replaceSync(this.#layoutCss);
      this.#lastCss = this.#layoutCss;
    }
    this.#bridge();
    // The update may have moved the focused cell to another node (recycling, or the focused
    // row joining the window): keep focus on the focused cell.
    // Focus already in the edited filter cell stays on its control.
    const target = this.#focusTarget();
    const active = this.shadowRoot!.activeElement;
    const editing = active?.matches('.f') && target?.contains(active);
    if (this.#hadFocus && target && active !== target && !editing) {
      target.focus({ preventScroll: true });
    }
  }

  /** Sets a px length (or a translation) on `el` when it differs from the current value. */
  #set(el: HTMLElement | null, name: string, px: number) {
    const value = name === 'transform' ? `translateY(${px}px)` : `${px}px`;
    if (el && el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
  }

  /** The element that takes focus for the focused cell: its widget, else the cell. */
  #focusTarget() {
    const { r, c } = this.#focus;
    const cell = this.renderRoot.querySelector<HTMLElement>(`[data-r="${r}"] > [data-c="${c}"]`);
    return cell?.querySelector<HTMLElement>('button,input:not(.f)') ?? cell;
  }

  /** Runs `renderCell` for bridge cells whose row or column changed, and cleans up the rest. */
  #bridge() {
    const seen = new Set<HTMLElement>();
    for (const mount of this.renderRoot.querySelectorAll<HTMLElement>('.mount')) {
      const cell = mount.parentElement!;
      const def = this.#cols[Number(cell.dataset.c)]!.def!;
      const row = this.#model.getRow(Number(cell.parentElement!.dataset.r) - this.#headerRows);
      seen.add(mount);
      const entry = this.#mounts.get(mount);
      if (entry && entry.row === row && entry.def === def) continue;
      entry?.cleanup?.();
      mount.replaceChildren();
      const cleanup = row === undefined ? undefined : def.renderCell!(mount, row);
      this.#mounts.set(mount, { row, def, cleanup });
    }
    for (const [mount, { cleanup }] of this.#mounts) {
      if (!seen.has(mount)) {
        cleanup?.();
        this.#mounts.delete(mount);
      }
    }
  }

  /** Grid navigation (see {@link dataGridKeyboard}). */
  #onKeydown(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    const { r, c } = this.#focus;
    if (target.matches('.e')) {
      // The cell editor keeps its keys; Enter commits and Escape cancels.
      if (event.key === 'Enter' || event.key === 'Escape') {
        event.preventDefault();
        void this.#endEdit(event.key === 'Enter', true);
      }
      return;
    }
    if (target.matches('.f')) {
      // A filter control keeps its keys; Escape goes back to the cell.
      if (event.key === 'Escape') {
        event.preventDefault();
        this.#editing = -1;
        this.requestUpdate();
        target.closest<HTMLElement>('[data-c]')!.focus();
      }
      return;
    }
    // Text entry inside a cell keeps its keys.
    if (target.matches('input:not([type="checkbox"],[type="radio"]),select,textarea')) return;
    const count = this.#model.getRowCount();
    const lastRow = this.#headerRows + count - 1;
    const lastCol = this.#cols.length - 1;
    const step = this.#localize.dir === 'rtl' ? -1 : 1;
    const page = Math.max(
      1,
      Math.floor((this.#viewportHeight - this.#headHeight) / this.#rowHeight),
    );
    const key =
      (event.ctrlKey || event.metaKey ? 'Control+' : '') +
      (event.altKey ? (event.shiftKey ? 'Alt+Shift+' : 'Alt+') : '') +
      event.key;
    const def = this.#cols[c]?.def;
    const wider = ({ 'Alt+ArrowRight': step, 'Alt+ArrowLeft': -step } as Record<string, number>)[
      key
    ];
    const moves: Record<string, [number, number]> = {
      ArrowRight: [r, c + step],
      ArrowLeft: [r, c - step],
      ArrowDown: [r + 1, c],
      ArrowUp: [r - 1, c],
      Home: [r, 0],
      End: [r, lastCol],
      'Control+Home': [0, 0],
      'Control+End': [lastRow, lastCol],
      PageDown: [r + page, c],
      PageUp: [Math.max(r < this.#headerRows ? 0 : this.#headerRows, r - page), c],
    };
    const move = moves[key];
    if (move) {
      event.preventDefault();
      void this.#moveTo(move[0], move[1]);
    } else if ((key === 'Enter' || key === 'F2') && r === 1 && this.#headerRows === 2) {
      const control = target.querySelector<HTMLElement>('.f');
      if (control) {
        event.preventDefault();
        this.#editing = c;
        this.requestUpdate();
        void this.updateComplete.then(() => control.focus());
      }
    } else if ((key === 'Enter' || key === 'F2') && this.#canEdit(r, c)) {
      event.preventDefault();
      void this.#startEdit(r, c);
    } else if (
      key === 'Enter' &&
      r >= this.#headerRows &&
      target.getAttribute('role') === 'gridcell'
    ) {
      event.preventDefault();
      this.#activate(r - this.#headerRows);
    } else if (key === ' ' && !target.matches('button,input')) {
      // Controls toggle themselves (their `change` or `click` does the work).
      event.preventDefault();
      const row = r >= this.#headerRows ? this.#model.getRow(r - this.#headerRows) : undefined;
      if (row !== undefined && this.selection !== 'none') this.#toggle(this.#model.getRowKey(row));
    } else if (
      key === 'Control+a' &&
      this.selection === 'multiple' &&
      this.#model.mode === 'client'
    ) {
      event.preventDefault();
      this.#selectAll(true);
    } else if (key.startsWith('Alt+Shift+Arrow') && r === 0 && def && this.reorderable) {
      event.preventDefault();
      const group = this.#group(def);
      const delta = key.endsWith('Right') ? step : key.endsWith('Left') ? -step : 0;
      const target = delta && group[group.indexOf(def) + delta];
      if (target) void this.#move(def, { columnOrder: this.#orderWith(def, target) });
    } else if (key === 'Alt+ArrowDown' && r === 0 && def && this.#menu()) {
      event.preventDefault();
      void this.#openMenu(def);
    } else if (wider && r === 0 && def && this.resizable) {
      event.preventDefault();
      const prev = this.columnWidths;
      this.#setWidth(def, columnWidth(def, prev) + wider * 16);
      this.#resized(def, prev);
    }
  }

  /** Sets the user width of `def`, clamped to its `minWidth` (at least 40 px) and `maxWidth`. */
  #setWidth(def: ColumnDef<Row>, width: number) {
    const min = def.minWidth ?? MIN_WIDTH;
    const clamped = Math.round(Math.min(def.maxWidth ?? Infinity, Math.max(min, width)));
    this.columnWidths = { ...this.columnWidths, [def.id]: clamped };
  }

  /**
   * After a resize: fires the cancelable `ui-column-resize` (cancelling puts `prev` back) and
   * announces the width. Nothing happens when the width did not change.
   */
  #resized(def: ColumnDef<Row>, prev: Record<string, number>) {
    const width = columnWidth(def, this.columnWidths);
    if (width === columnWidth(def, prev)) {
      this.columnWidths = prev;
      return;
    }
    const detail = { column: def.id, width, columnWidths: this.columnWidths };
    if (
      this.emit<DataGridColumnResizeDetail>('ui-column-resize', detail, { cancelable: true })
        .defaultPrevented
    ) {
      this.columnWidths = prev;
    } else void announce(this.#localize.term('columnResized', def.header, width));
  }

  /** The column menu feature, when the grid offers the menu and it has loaded. */
  #menu() {
    return this.reorderable || this.resizable ? this.#f.menu : undefined;
  }

  /** The columns of `def`'s pinned group, in display order. */
  #group(def: ColumnDef<Row>) {
    const { start, center, end } = this.#model.getColumnLayout();
    return start.includes(def) ? start : end.includes(def) ? end : center;
  }

  /** The column order with `def` moved to the place of `target`. */
  #orderWith(def: ColumnDef<Row>, target: ColumnDef<Row>) {
    return [...moveColumnTo(this.columns, this.columnOrder, def.id, target.id)];
  }

  /**
   * Moves or pins `def` through the cancelable `ui-column-move`; then announces the column's new
   * position and moves focus to its header.
   */
  async #move(def: ColumnDef<Row>, next: { columnOrder?: string[]; columnPinning?: Pinning }) {
    const detail = {
      column: def.id,
      columnOrder: next.columnOrder ?? this.columnOrder,
      columnPinning: next.columnPinning ?? this.columnPinning,
    };
    if (
      this.emit<DataGridColumnMoveDetail>('ui-column-move', detail, { cancelable: true })
        .defaultPrevented
    ) {
      return;
    }
    this.columnOrder = detail.columnOrder;
    this.columnPinning = detail.columnPinning;
    await this.updateComplete;
    const c = this.#cols.findIndex((col) => col.def === def);
    void announce(this.#localize.term('columnMoved', def.header, c + 1));
    await this.#moveTo(0, c);
  }

  /** Pins `def` to an edge, or unpins it (`false`). */
  #pin(def: ColumnDef<Row>, pin: 'start' | 'end' | false) {
    return this.#move(def, { columnPinning: { ...this.columnPinning, [def.id]: pin } });
  }

  /** A press on a header of a reorderable grid: the reorder feature follows a drag. */
  #startDrag(event: PointerEvent, def: ColumnDef<Row>) {
    if (event.button !== 0 || (event.target as HTMLElement).closest('.rz,.cm')) return;
    const defs: ColumnDef<Row>[] = [];
    const cells: HTMLElement[] = [];
    for (const d of this.#group(def)) {
      const c = this.#cols.findIndex((col) => col.def === d);
      const cell = this.renderRoot.querySelector<HTMLElement>(`[data-r="0"] > [data-c="${c}"]`);
      if (cell) {
        defs.push(d);
        cells.push(cell);
      }
    }
    this.#f.reorder?.dragColumn(event, {
      cells,
      from: defs.indexOf(def),
      drop: (to) => void this.#move(def, { columnOrder: this.#orderWith(def, defs[to]!) }),
    });
  }

  /** Column the menu is for. */
  #menuFor: string | undefined;
  #menuOpen = false;
  #menuCleanup: (() => void) | undefined;

  /** Opens the column menu from the keyboard. */
  async #openMenu(def: ColumnDef<Row>) {
    this.#menuFor = def.id;
    this.requestUpdate();
    await this.updateComplete;
    const panel = this.renderRoot.querySelector<HTMLElement>('.menu')!;
    if (!panel.matches(':popover-open')) panel.showPopover();
  }

  /** The menu opened (focus its first item) or closed (focus goes back to its header). */
  async #menuToggled(event: ToggleEvent) {
    const panel = event.target as HTMLElement;
    const def = this.#model.getColumn(this.#menuFor ?? '');
    if (event.newState === 'open') {
      this.#menuOpen = true;
      this.requestUpdate();
      await this.updateComplete;
      panel.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
      const anchor = this.renderRoot.querySelector<HTMLElement>('.cm[aria-expanded="true"]');
      if (anchor) this.#menuCleanup = await this.#f.menu?.placeMenu(anchor, panel);
      return;
    }
    this.#menuCleanup?.();
    this.#menuCleanup = undefined;
    this.#menuOpen = false;
    this.requestUpdate();
    // Escape (focus is lost or left in the menu): back to the header. Not when the user
    // clicked or tabbed somewhere else.
    const active = document.activeElement;
    const inner = this.shadowRoot!.activeElement;
    const lost = !active || active === document.body;
    if (def && (lost || (active === this && (!inner || inner.closest('.menu,.cm'))))) {
      const c = this.#cols.findIndex((col) => col.def === def);
      if (c >= 0) await this.#moveTo(0, c);
    }
  }

  /** A column menu item. */
  #menuAction(def: ColumnDef<Row>, action: ColumnMenu.MenuAction) {
    this.renderRoot.querySelector<HTMLElement>('.menu')?.hidePopover();
    const rtl = this.#localize.dir === 'rtl';
    const group = this.#group(def);
    if (action === 'left' || action === 'right') {
      const target = group[group.indexOf(def) + ((action === 'left') !== rtl ? -1 : 1)];
      if (target) void this.#move(def, { columnOrder: this.#orderWith(def, target) });
    } else if (action === 'pin-left') void this.#pin(def, rtl ? 'end' : 'start');
    else if (action === 'pin-right') void this.#pin(def, rtl ? 'start' : 'end');
    else if (action === 'unpin') void this.#pin(def, false);
    else {
      const prev = this.columnWidths;
      this.#setWidth(def, columnWidth(def, prev) + (action === 'wider' ? 16 : -16));
      this.#resized(def, prev);
    }
  }

  /** What the column menu offers for the column it is for. */
  #menuOptions(): ColumnMenu.MenuOptions | undefined {
    const def = this.#model.getColumn(this.#menuFor ?? '');
    if (!def) return undefined;
    const t = this.#localize;
    const rtl = t.dir === 'rtl';
    const { start, end } = this.#model.getColumnLayout();
    const group = this.#group(def);
    const i = group.indexOf(def);
    const prev = i > 0;
    const next = i < group.length - 1;
    const pin = start.includes(def) ? 'start' : end.includes(def) ? 'end' : undefined;
    return {
      label: t.term('columnOptions', def.header),
      localize: t,
      reorderable: this.reorderable,
      resizable: this.resizable,
      pinned: pin && ((pin === 'start') !== rtl ? 'left' : 'right'),
      canLeft: rtl ? next : prev,
      canRight: rtl ? prev : next,
      act: (action) => this.#menuAction(def, action),
      toggle: (event) => void this.#menuToggled(event),
    };
  }

  /** A drag of a header's resize handle (the resize feature follows the pointer). */
  #startResize(event: PointerEvent, def: ColumnDef<Row>) {
    if (event.button !== 0 || !this.#f.resize) return;
    const prev = this.columnWidths;
    this.#f.resize.dragResize(event, {
      width: columnWidth(def, prev),
      min: def.minWidth ?? MIN_WIDTH,
      max: def.maxWidth ?? Infinity,
      rtl: this.#localize.dir === 'rtl',
      move: (width) => this.#setWidth(def, width),
      end: () => this.#resized(def, prev),
    });
  }

  /** Header activation: the next sort for the column, through a cancelable event. */
  #sortBy(def: ColumnDef<Row>, multi: boolean) {
    const sort = nextSortModel(this.sort, def, multi);
    const direction = sort.find((s) => s.id === def.id)?.direction ?? null;
    const detail = { sort, column: def.id, direction };
    if (
      !this.emit<DataGridSortChangeDetail>('ui-sort-change', detail, { cancelable: true })
        .defaultPrevented
    ) {
      this.sort = [...sort];
      const t = this.#localize;
      const primary = sort[0];
      const name = primary && this.#model.getColumn(primary.id)?.header;
      void announce(
        !primary || !name
          ? t.term('sortCleared')
          : primary.direction === 'asc'
            ? t.term('sortedAscending', name)
            : t.term('sortedDescending', name),
      );
    }
  }

  /** Asks to change the selection with a cancelable event; if cancelled, puts the controls back. */
  #select(selected: string[]) {
    const event = this.emit<DataGridSelectionChangeDetail>(
      'ui-selection-change',
      { selected },
      { cancelable: true },
    );
    if (!event.defaultPrevented) {
      this.selected = selected;
      void announce(this.#localize.term('selectedCount', selected.length));
      return;
    }
    for (const input of this.renderRoot.querySelectorAll<HTMLInputElement>('.r input')) {
      const key = input.dataset.key;
      input.checked =
        key === undefined ? this.#model.getSelectAllState() === 'all' : this.#model.isSelected(key);
    }
  }

  #toggle(key: string, on = !this.#model.isSelected(key)) {
    const others = this.selected.filter((k) => k !== key);
    this.#select(on ? (this.selection === 'single' ? [key] : [...others, key]) : others);
  }

  /** "Select all": adds (or removes) every row in the result, keeping selected rows filtered out. */
  #selectAll(on: boolean) {
    const keys = new Set(this.selected);
    for (const row of this.#model.getSortedRows()) {
      const key = this.#model.getRowKey(row);
      if (on) keys.add(key);
      else keys.delete(key);
    }
    this.#select([...keys]);
  }

  /** Selection controls: a row's checkbox or radio button, or "select all". */
  #onChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.matches('.r input[type="checkbox"],.r input[type="radio"]')) return;
    const key = input.dataset.key;
    if (key === undefined) this.#selectAll(input.checked);
    else this.#toggle(key, input.checked);
  }

  /** A filter control changed: the new filters, through a cancelable event. */
  #onInput(event: Event) {
    const control = event.target as HTMLElement;
    const filtering = this.#f.filtering;
    if (!filtering || !control.matches('.f')) return;
    const cell = control.closest<HTMLElement>('[data-c]')!;
    const def = this.#cols[Number(cell.dataset.c)]!.def!;
    const current = this.filters.find((f) => f.id === def.id);
    const next = filtering.readFilter(def, cell, this.rows, current);
    if (JSON.stringify(next) === JSON.stringify(current)) return;
    const filters: ColumnFilter[] = this.filters.filter((f) => f.id !== def.id);
    if (next) filters.push(next);
    const detail = { filters, column: def.id };
    if (
      this.emit<DataGridFilterChangeDetail>('ui-filter-change', detail, { cancelable: true })
        .defaultPrevented
    ) {
      filtering.writeFilter(def, cell, current, this.rows);
      return;
    }
    this.filters = filters;
    // The row count, once typing pauses.
    clearTimeout(this.#announceTimer);
    this.#announceTimer = setTimeout(() => {
      void announce(this.#localize.term('rowCount', this.#model.getRowCount()));
    }, 500);
  }

  /** Leaving the edited filter cell ends editing. */
  #onFocusOut(event: FocusEvent) {
    // Focus leaving the cell editor commits the edit.
    if ((event.target as HTMLElement).matches('.e')) void this.#endEdit(true, false);
    if (this.#editing < 0) return;
    const cell = (event.target as HTMLElement).closest('[data-c]');
    if (!cell?.contains(event.relatedTarget as Node | null)) {
      this.#editing = -1;
      this.requestUpdate();
    }
  }

  #onDblClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    const r = Number(target.closest<HTMLElement>('.rows > .r')?.dataset.r);
    const c = Number(target.closest<HTMLElement>('[data-c]')?.dataset.c);
    if (target.matches('.e') || Number.isNaN(r)) return;
    // A double click edits an editable cell, and activates the row anywhere else.
    if (this.#canEdit(r, c)) void this.#startEdit(r, c);
    else this.#activate(r - this.#headerRows);
  }

  /** The cell being edited: grid row and column, and what the edit is about. */
  #edit: { r: number; c: number; def: ColumnDef<Row>; row: Row; index: number } | undefined;

  /** `true` when the column of `def` is editable for `row`. */
  #editable(def: ColumnDef<Row> | undefined, row: Row | undefined) {
    if (!def?.editable || row === undefined) return false;
    return typeof def.editable === 'function' ? def.editable(row) : true;
  }

  /** `true` when cell (r, c) is a data cell that can be edited now. */
  #canEdit(r: number, c: number) {
    const index = r - this.#headerRows;
    return (
      index >= 0 &&
      !!this.#f.editing &&
      this.#editable(this.#cols[c]?.def, this.#model.getRow(index))
    );
  }

  /** Puts an editor in cell (r, c), focused with its text selected. */
  async #startEdit(r: number, c: number) {
    const index = r - this.#headerRows;
    this.#edit = { r, c, def: this.#cols[c]!.def!, row: this.#model.getRow(index)!, index };
    this.#focus = { r, c };
    this.requestUpdate();
    await this.updateComplete;
    const input = this.renderRoot.querySelector<HTMLInputElement>('.e');
    input?.focus();
    input?.select();
  }

  /**
   * Ends the edit. `commit` reads the editor and, when the value changed, fires the cancelable
   * `ui-cell-edit-commit`; unless it is cancelled the value is written into the row. `refocus`
   * (Enter, Escape) puts focus back on the cell; focus leaving the editor goes where it went.
   */
  async #endEdit(commit: boolean, refocus: boolean) {
    const edit = this.#edit;
    const input = this.renderRoot.querySelector<HTMLInputElement>('.e');
    if (!edit) return;
    this.#edit = undefined;
    if (!input) {
      this.requestUpdate();
      return;
    }
    const { def, row, index } = edit;
    const oldValue = getCellValue(row, def);
    const value = this.#f.editing!.readValue(input, oldValue);
    if (commit && !Object.is(value, oldValue)) {
      const detail = {
        row,
        key: this.#model.getRowKey(row),
        column: def.id,
        index,
        value,
        oldValue,
      };
      const event = this.emit<DataGridCellEditCommitDetail<Row>>('ui-cell-edit-commit', detail, {
        cancelable: true,
      });
      if (!event.defaultPrevented && this.#f.editing!.writeValue(row, def, value)) {
        // The row changed in place: run the pipeline again (sort and filters may move it).
        if (this.#model.mode === 'client') this.#model.setRows([...this.#model.getRows()]);
      }
    }
    this.requestUpdate();
    await this.updateComplete;
    if (refocus) this.#focusTarget()?.focus({ preventScroll: true });
  }

  /** Fires `ui-row-activate` for the row at `index`. */
  #activate(index: number) {
    const row = this.#model.getRow(index);
    if (row !== undefined) {
      this.emit<DataGridRowActivateDetail<Row>>('ui-row-activate', {
        row,
        key: this.#model.getRowKey(row),
        index,
      });
    }
  }

  /**
   * Moves focus to cell (r, c), clamped to the grid: scrolls the row clear of the sticky header
   * and the column clear of the pinned columns, renders, then focuses the cell or its control.
   */
  async #moveTo(row: number, col: number) {
    const lastRow = this.#headerRows + this.#model.getRowCount() - 1;
    const r = Math.max(0, Math.min(row, lastRow));
    const c = Math.max(0, Math.min(col, this.#cols.length - 1));
    this.#focus = { r, c };
    const body = this.#scroller ?? this.#body()!;
    const index = r - this.#headerRows;
    if (index >= 0) {
      const size = this.#rowHeight;
      const visible = this.#viewportHeight - this.#headHeight;
      const top = this.#scrollTop;
      let y = top;
      if (index * size < top) y = index * size;
      else if ((index + 1) * size > top + visible) y = (index + 1) * size - visible;
      if (this.#model.getRowCount() * size > MAX_SIZE) this.#virtual.scrollToIndex(index);
      else if (y !== top) body.scrollTop = this.#scrollTop = y;
    }
    const center = c - this.#centerFrom;
    const offset = this.#centerOffsets[center];
    if (offset !== undefined) {
      const width = this.#cols[c]!.width;
      const visible = this.#viewportWidth - this.#pinStart - this.#pinEnd;
      let x = this.#scrollLeft;
      if (offset < x) x = offset;
      else if (offset + width > x + visible) x = offset + width - visible;
      if (x !== this.#scrollLeft) {
        // Known before the next render, so the column window already includes the column.
        this.#scrollLeft = this.#scrollX = x;
        body.scrollLeft = this.#localize.dir === 'rtl' ? -x : x;
      }
    }
    this.requestUpdate();
    await this.updateComplete;
    this.#focusTarget()?.focus({ preventScroll: true });
  }

  /** Moves the tab stop to the cell the user clicked or tabbed to. */
  #onFocusIn(event: FocusEvent) {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-c]');
    const r = Number(cell?.parentElement?.dataset.r);
    if (!cell || Number.isNaN(r)) return;
    const c = Number(cell.dataset.c);
    // Clicking or tabbing into a filter control edits its cell.
    if ((event.target as HTMLElement).matches('.f') && this.#editing !== c) {
      this.#editing = c;
      this.requestUpdate();
    }
    if (r !== this.#focus.r || c !== this.#focus.c) {
      this.#focus = { r, c };
      this.requestUpdate();
    }
  }

  /** `tabindex` of cell (r, c): one cell in the grid is tabbable. */
  #tabIndex(r: number, c: number): number {
    return r === this.#focus.r && c === this.#focus.c ? 0 : -1;
  }

  #pinAttrs(col: GridColumn<Row>) {
    return {
      ps: col.pin === 's' ? col.k : nothing,
      pe: col.pin === 'e' ? col.k : nothing,
    };
  }

  #align(def: ColumnDef<Row>) {
    return def.align && def.align !== 'start' ? def.align : nothing;
  }

  /** A header cell: "select all", a sort button, or the header text. */
  #headerCell(col: GridColumn<Row>) {
    const { def, index: c } = col;
    const { ps, pe } = this.#pinAttrs(col);
    const tab = this.#tabIndex(0, c);
    if (!def) {
      const t = this.#localize;
      const state = this.#model.getSelectAllState();
      // "Select all" needs every row's key: client mode only (see RFC-0033).
      const all = this.selection === 'multiple' && this.#model.mode === 'client';
      return html`<div
        role="columnheader"
        aria-colindex=${c + 1}
        data-c=${c}
        data-ps=${ps}
        tabindex=${all ? nothing : tab}
        class="sel"
      >
        ${
          all
            ? html`<input
                type="checkbox"
                tabindex=${tab}
                aria-label=${t.term('selectAllRows')}
                .checked=${state === 'all'}
                .indeterminate=${state === 'some'}
              />`
            : html`<span class="hidden">${t.term('selectAllRows')}</span>`
        }
      </div>`;
    }
    const sortable = def.sortable !== false;
    const menu = this.#menu();
    const keys = menu ? 'Alt+ArrowDown' : nothing;
    const drag = this.reorderable && this.#f.reorder;
    const index = this.sort.findIndex((s) => s.id === def.id);
    const item = this.sort[index];
    const ariaSort =
      index === 0 ? (item!.direction === 'asc' ? 'ascending' : 'descending') : nothing;
    return html`<div
      role="columnheader"
      aria-colindex=${c + 1}
      aria-sort=${ariaSort}
      data-c=${c}
      data-ps=${ps}
      data-pe=${pe}
      data-align=${this.#align(def)}
      class=${menu ? 'hm' : nothing}
      tabindex=${sortable ? nothing : tab}
      aria-keyshortcuts=${sortable ? nothing : keys}
      @pointerdown=${drag ? (e: PointerEvent) => this.#startDrag(e, def) : nothing}
    >
      ${
        sortable
          ? html`<button
              type="button"
              class="sort"
              tabindex=${tab}
              aria-keyshortcuts=${keys}
              @click=${(e: MouseEvent) => this.#sortBy(def, e.shiftKey)}
            >
              <span class="text">${def.header}</span>
              <svg
                aria-hidden="true"
                width="1em"
                height="1em"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  d=${!item ? 'm7 9 5-5 5 5M7 15l5 5 5-5' : item.direction === 'asc' ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'}
                />
              </svg>
              ${this.sort.length > 1 && item ? html`<span class="order" aria-hidden="true">${index + 1}</span>` : nothing}
            </button>`
          : menu
            ? html`<span class="text">${def.header}</span>`
            : def.header
      }
      ${
        menu
          ? menu.menuButton(
              this.#localize.term('columnOptions', def.header),
              this.#menuOpen && this.#menuFor === def.id,
              () => {
                this.#menuFor = def.id;
                this.requestUpdate();
              },
            )
          : nothing
      }
      ${
        this.resizable && this.#f.resize
          ? html`<span
              class="rz"
              aria-hidden="true"
              @pointerdown=${(e: PointerEvent) => this.#startResize(e, def)}
            ></span>`
          : nothing
      }
    </div>`;
  }

  /** A filter row cell: the column's filter controls, or empty. */
  #filterCell(col: GridColumn<Row>) {
    const { def, index: c } = col;
    const { ps, pe } = this.#pinAttrs(col);
    return html`<div
      role="gridcell"
      class="filter"
      aria-colindex=${c + 1}
      data-c=${c}
      data-ps=${ps}
      data-pe=${pe}
      tabindex=${this.#tabIndex(1, c)}
    >
      ${
        def?.filter
          ? this.#f.filtering!.filterControls({
              def,
              filter: this.filters.find((f) => f.id === def.id),
              rows: this.rows,
              localize: this.#localize,
              tab: this.#editing === c ? 0 : -1,
            })
          : nothing
      }
    </div>`;
  }

  /** A data cell: `cell` template, `renderCell` bridge, or text (`format`). */
  #cell(col: GridColumn<Row>, row: Row | undefined, r: number, key: string, on: boolean) {
    const { ps, pe } = this.#pinAttrs(col);
    const def = col.def;
    if (!def) {
      const first = this.#cols.find((c) => c.def)?.def;
      const name = first && row !== undefined ? this.#text(first, row) : key;
      return html`<div
        role="gridcell"
        aria-colindex=${col.index + 1}
        data-c=${col.index}
        data-ps=${ps}
        class="sel"
      >
        ${
          row === undefined
            ? nothing
            : html`<input
                type=${this.selection === 'single' ? 'radio' : 'checkbox'}
                tabindex=${this.#tabIndex(r, col.index)}
                data-key=${key}
                aria-label=${this.#localize.term('selectRow', name)}
                .checked=${on}
              />`
        }
      </div>`;
    }
    let content: unknown = nothing;
    const edit = this.#edit;
    const editable = this.#editable(def, row);
    if (edit && edit.r === r && edit.c === col.index && row !== undefined) {
      content = this.#f.editing!.editor(getCellValue(row, def), def.header);
    } else if (row !== undefined) {
      if (def.cell) content = def.cell(row);
      else if (def.renderCell) content = html`<div class="mount"></div>`;
      else content = this.#text(def, row);
    }
    return html`<div
      role="gridcell"
      aria-colindex=${col.index + 1}
      data-c=${col.index}
      data-ps=${ps}
      data-pe=${pe}
      data-align=${this.#align(def)}
      ?data-edit=${content !== nothing && edit?.r === r && edit.c === col.index}
      aria-readonly=${this.#f.editing && !editable ? 'true' : nothing}
      tabindex=${this.#tabIndex(r, col.index)}
    >
      ${content}
    </div>`;
  }

  /** Text of a cell: `format`, else the value as text. */
  #text(def: ColumnDef<Row>, row: Row) {
    const value = getCellValue(row, def);
    return def.format ? def.format(value, row) : value == null ? '' : String(value);
  }

  #gap() {
    return html`<div class="gap" role="none"></div>`;
  }

  /** One data row; `index` is the position in the sorted and filtered rows. */
  #row(index: number) {
    const model = this.#model;
    const row = model.getRow(index);
    const r = index + this.#headerRows;
    const key = row === undefined ? '' : model.getRowKey(row);
    const selectable = this.selection !== 'none';
    const on = selectable && row !== undefined && model.isSelected(key);
    return html`<div
      role="row"
      class="r"
      aria-rowindex=${r + 1}
      aria-selected=${selectable ? String(on) : nothing}
      ?data-selected=${on}
      ?data-loading=${row === undefined}
      data-r=${r}
    >
      ${this.#rendered.map((col) => (col ? this.#cell(col, row, r, key, on) : this.#gap()))}
    </div>`;
  }

  override render() {
    const count = this.#model.getRowCount();
    // Server mode: unknown total until the first response; busy while a request is pending.
    const status = this.#model.getServerStatus();
    const { start, end } = this.#virtual.range;
    const hasLabel = this.#slots.has('label');
    const focused = this.#focus.r - this.#headerRows;
    // Rows are recycled by slot (no keys, TDD §19): row `i` always renders in slot
    // `i % size`, so scrolling by one row re-renders one row, not all of them. Each row is
    // placed with its own transform. The focused row stays rendered when it scrolls out of the
    // window, so focus is kept.
    const size = end - start;
    const slots = new Array<number>(size);
    for (let i = start; i < end; i++) slots[i % size] = i;
    const rows = slots.map((i) => this.#row(i));
    // The grid (the scroll container) gets tabindex="-1": Firefox otherwise makes a scroll
    // container a tab stop of its own, before the grid's single tabbable cell.
    return html`
      <div part="label" id="label" ?hidden=${!hasLabel}><slot name="label"></slot></div>
      <div
        part="body"
        role="grid"
        tabindex="-1"
        aria-label=${hasLabel ? nothing : this.label || nothing}
        aria-labelledby=${hasLabel ? 'label' : nothing}
        aria-rowcount=${status && !status.totalKnown ? -1 : this.#headerRows + count}
        aria-busy=${status?.loading ? 'true' : nothing}
        aria-colcount=${this.#cols.length}
        aria-multiselectable=${this.selection === 'multiple' ? 'true' : nothing}
        @focusin=${this.#onFocusIn}
        @keydown=${this.#onKeydown}
        @dblclick=${this.#onDblClick}
        @change=${this.#onChange}
        @input=${this.#onInput}
        @focusout=${this.#onFocusOut}
      >
        <div part="header" class="head" role="rowgroup">
          <div role="row" class="r" aria-rowindex="1" data-r="0">
            ${this.#rendered.map((col) => (col ? this.#headerCell(col) : this.#gap()))}
          </div>
          ${
            this.#headerRows === 2
              ? html`<div role="row" class="r filters" aria-rowindex="2" data-r="1">
                  ${this.#rendered.map((col) => (col ? this.#filterCell(col) : this.#gap()))}
                </div>`
              : nothing
          }
        </div>
        <div class="rows" role="rowgroup">
          ${rows}
          ${
            focused >= 0 && focused < count && (focused < start || focused >= end)
              ? this.#row(focused)
              : nothing
          }
        </div>
      </div>
      <div class="probe" aria-hidden="true"></div>
      ${this.#menu()?.menuPanel(this.#menuOptions()) ?? nothing}
    `;
  }
}
