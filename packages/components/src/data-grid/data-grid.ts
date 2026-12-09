import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';
import { ResizeController } from '@heliumui/core/resize';
import { VirtualizerController, computeRange } from '@heliumui/core/virtualizer';

import styles from './data-grid.styles.js';
import {
  autoKey,
  columnWindow,
  createGridModel,
  getCellValue,
  type ColumnDef,
  type GridModel,
} from './model/index.js';

export type {
  ColumnDef,
  ColumnFilter,
  DateFilter,
  FilterModel,
  NumberFilter,
  SelectionMode,
  SetFilter,
  SortDirection,
  SortItem,
  SortModel,
  TextFilter,
} from './model/types.js';

/** A row of data: any object. */
export type DataGridRow = Record<string, unknown>;

/** `detail` of `ui-viewport-change`. */
export interface DataGridViewportChangeDetail {
  /** Index of the first row in view (in the sorted and filtered rows). */
  first: number;
  /** Index of the last row in view. */
  last: number;
}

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
 * `rows`.
 *
 * @tag ui-data-grid
 * @status experimental
 * @since 0.1.0
 * @size grid
 * @reserve display: block; block-size: var(--ui-data-grid-height, 24rem)
 * @slot label - A visible label. Use the `label` attribute for a name that is not shown.
 * @csspart label - The visible label. Not rendered without the `label` slot.
 * @csspart body - The scroll container, the element with `role="grid"`.
 * @csspart header - The header row group, sticky at the top.
 * @cssprop --ui-data-grid-height - Block size of the grid. Defaults to `24rem`.
 * @cssprop --ui-data-grid-header-bg - Header background. Defaults to `--ui-color-surface-sunken`.
 * @cssprop --ui-data-grid-row-selected-bg - Background of selected rows. Defaults to `--ui-color-selection-bg`.
 * @cssprop --ui-data-grid-row-selected-color - Text colour of selected rows. Defaults to `--ui-color-selection-fg`.
 * @fires {CustomEvent<DataGridViewportChangeDetail>} ui-viewport-change - The rows in view changed because the grid scrolled (for analytics or prefetching). Not fired for the first render.
 */
export class UiDataGrid<Row = DataGridRow> extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    columns: { attribute: false },
    rows: { attribute: false },
    rowKey: { attribute: false },
    label: { reflect: true, useDefault: true },
  };

  /** The columns (TDD §19 `ColumnDef`): `id`, `header`, `field` or `accessor`, `width`, `pinned`, `align`, `format`, `cell`, `renderCell`. */
  columns: ColumnDef<Row>[] = [];

  /** The data, one object per row. */
  rows: Row[] = [];

  /** The key of a row, for selection. Default: its `id` property, else one key per row object. */
  rowKey: ((row: Row) => string) | undefined = undefined;

  /** Accessible name of the grid, not shown. The `label` slot shows a visible one instead. */
  label = '';

  readonly #slots = new HasSlotController(this, ['label']);
  readonly #model: GridModel<Row> = createGridModel<Row>({
    columns: [],
    rowKey: (row) => (this.rowKey ?? defaultKey)(row),
  });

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

  /** Header rows above the data (the header). */
  #headerRows = 1;
  /** Every visible column, in display order. */
  #cols: GridColumn<Row>[] = [];
  /** Rendered columns; `null` is a gap standing in for scrolled-out columns. */
  #rendered: (GridColumn<Row> | null)[] = [];
  #width = 0;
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
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#scroller?.removeEventListener('scroll', this.#onScroll);
    this.#scroller = undefined;
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    for (const { cleanup } of this.#mounts.values()) cleanup?.();
    this.#mounts.clear();
  }

  /** Scrolls row `index` (in the sorted and filtered rows) into view. */
  scrollToIndex(index: number, align: 'start' | 'nearest' = 'nearest'): void {
    this.#virtual.scrollToIndex(index, align);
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
    const model = this.#model;
    if (changed.has('columns')) model.setColumns(this.columns);
    if (changed.has('rows')) model.setRows(this.rows);
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    this.#sync(changed);
    this.#layout();
  }

  /** Columns, their widths, pinning and the column window (no layout reads). */
  #layout() {
    const model = this.#model;
    const layout = model.getColumnLayout();
    const cols: GridColumn<Row>[] = [];
    const add = (def: ColumnDef<Row> | undefined, width: number, pin?: 's' | 'e') =>
      cols.push({ def, index: cols.length, width, pin, offset: 0, k: 0 });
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
    // A recycled node may now show another cell: keep focus on the focused cell.
    const active = this.shadowRoot!.activeElement as HTMLElement | null;
    const target = this.#focusTarget();
    if (active?.closest('[data-r]') && target && active !== target) {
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
    return cell?.querySelector<HTMLElement>('button,input,select') ?? cell;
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

  /** Moves the tab stop to the cell the user clicked or tabbed to. */
  #onFocusIn(event: FocusEvent) {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-c]');
    const r = Number(cell?.parentElement?.dataset.r);
    if (!cell || Number.isNaN(r)) return;
    const c = Number(cell.dataset.c);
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

  /** A header cell. */
  #headerCell(col: GridColumn<Row>) {
    const def = col.def!;
    const { ps, pe } = this.#pinAttrs(col);
    return html`<div
      role="columnheader"
      aria-colindex=${col.index + 1}
      data-c=${col.index}
      data-ps=${ps}
      data-pe=${pe}
      data-align=${this.#align(def)}
      tabindex=${this.#tabIndex(0, col.index)}
    >
      ${def.header}
    </div>`;
  }

  /** A data cell: `cell` template, `renderCell` bridge, or text (`format`). */
  #cell(col: GridColumn<Row>, row: Row | undefined, r: number) {
    const def = col.def!;
    const { ps, pe } = this.#pinAttrs(col);
    let content: unknown = nothing;
    if (row !== undefined) {
      if (def.cell) content = def.cell(row);
      else if (def.renderCell) content = html`<div class="mount"></div>`;
      else {
        const value = getCellValue(row, def);
        content = def.format ? def.format(value, row) : value == null ? '' : String(value);
      }
    }
    return html`<div
      role="gridcell"
      aria-colindex=${col.index + 1}
      data-c=${col.index}
      data-ps=${ps}
      data-pe=${pe}
      data-align=${this.#align(def)}
      tabindex=${this.#tabIndex(r, col.index)}
    >
      ${content}
    </div>`;
  }

  #gap() {
    return html`<div class="gap" role="none"></div>`;
  }

  /** One data row; `index` is the position in the sorted and filtered rows. */
  #row(index: number) {
    const row = this.#model.getRow(index);
    const r = index + this.#headerRows;
    return html`<div role="row" class="r" aria-rowindex=${r + 1} data-r=${r}>
      ${this.#rendered.map((col) => (col ? this.#cell(col, row, r) : this.#gap()))}
    </div>`;
  }

  override render() {
    const count = this.#model.getRowCount();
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
    return html`
      <div part="label" id="label" ?hidden=${!hasLabel}><slot name="label"></slot></div>
      <div
        part="body"
        role="grid"
        aria-label=${hasLabel ? nothing : this.label || nothing}
        aria-labelledby=${hasLabel ? 'label' : nothing}
        aria-rowcount=${this.#headerRows + count}
        aria-colcount=${this.#cols.length}
        @focusin=${this.#onFocusIn}
      >
        <div part="header" class="head" role="rowgroup">
          <div role="row" class="r" aria-rowindex="1" data-r="0">
            ${this.#rendered.map((col) => (col ? this.#headerCell(col) : this.#gap()))}
          </div>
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
    `;
  }
}
