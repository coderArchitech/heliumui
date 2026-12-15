import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';
import { LocalizeController } from '@heliumui/core/localize';

import styles from './table.styles.js';

/** A row of data: any object. */
export type TableRow = Record<string, unknown>;

/** Sort order of a column. */
export type TableSortDirection = 'ascending' | 'descending';

/** Which rows the user can select. */
export type TableSelection = 'none' | 'single' | 'multiple';

/** One column of a `ui-table`. */
export interface TableColumn<Row = TableRow> {
  /** Identifies the column in `sortColumn` and `ui-sort-change`. */
  id: string;
  /** Header text. */
  header: string;
  /** The row property shown in the column. Default: the property named `id`. */
  field?: string;
  /** Reads the cell value instead of `field`; also what the column sorts by. */
  value?: (row: Row) => unknown;
  /** Turns the cell value into text, for example a formatted date or amount. */
  format?: (value: unknown, row: Row) => string;
  /** Renders the cell instead of the text: a string or a Lit template. */
  cell?: (row: Row) => unknown;
  /** The header is a button that sorts by this column. */
  sortable?: boolean;
  /** Text alignment in the column; `end` suits numbers. Default `start`. */
  align?: 'start' | 'center' | 'end';
}

/** `detail` of `ui-sort-change`. */
export interface TableSortChangeDetail {
  /** The column the user sorted by. */
  column: string;
  /** The new order. */
  direction: TableSortDirection;
}

/** `detail` of `ui-selection-change`. */
export interface TableSelectionChangeDetail {
  /** The keys of the selected rows after the change. */
  selected: string[];
}

const valueOf = (column: TableColumn, row: TableRow) =>
  column.value ? column.value(row) : row[column.field ?? column.id];

const textOf = (column: TableColumn, row: TableRow) => {
  const value = valueOf(column, row);
  return column.format ? column.format(value, row) : String(value ?? '');
};

let ids = 0;

/**
 * A styled, semantic data table for up to a few hundred rows: rendered from `columns` and
 * `rows`, with sortable headers, row selection, a header that stays in view while the table
 * scrolls, and row height from the density tokens. Use `ui-data-grid` for large or editable
 * data.
 *
 * @tag ui-table
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr full
 * @reserve display: block
 * @slot label - A visible caption. Use the `label` attribute for a name that is not shown.
 * @csspart label - The caption. Not rendered without the `label` slot.
 * @csspart body - The scroll container around the table.
 * @csspart header - The header row.
 * @cssprop --ui-table-max-height - Block size after which the table scrolls under its header. Defaults to `none`.
 * @cssprop --ui-table-header-bg - Header background. Defaults to `--ui-color-surface-sunken`.
 * @cssprop --ui-table-row-selected-bg - Background of selected rows. Defaults to `--ui-color-selection-bg`.
 * @cssprop --ui-table-row-selected-color - Text colour of selected rows. Defaults to `--ui-color-selection-fg`.
 * @fires {CustomEvent<TableSortChangeDetail>} ui-sort-change - The user clicked a sortable header. Cancelable: `preventDefault()` keeps the current order. Not fired when `sortColumn` or `sortDirection` is set from code.
 * @fires {CustomEvent<TableSelectionChangeDetail>} ui-selection-change - The user selected or cleared rows (a row's control or "select all"). Cancelable: `preventDefault()` keeps the selection. Not fired when `selected` is set from code.
 */
export class UiTable extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    columns: { attribute: false },
    rows: { attribute: false },
    rowKey: { attribute: false },
    selected: { attribute: false },
    label: { reflect: true, useDefault: true },
    selection: { reflect: true, useDefault: true },
    sortColumn: { attribute: 'sort-column', reflect: true, useDefault: true },
    sortDirection: { attribute: 'sort-direction', reflect: true, useDefault: true },
    manualSort: { type: Boolean, attribute: 'manual-sort', reflect: true, useDefault: true },
  };

  /** The columns, in order. */
  columns: TableColumn[] = [];

  /** The data, one object per row. */
  rows: TableRow[] = [];

  /** The key of a row, for `selected`. Default: its `id` property, else its index in `rows`. */
  rowKey: (row: TableRow, index: number) => string = (row, index) => String(row.id ?? index);

  /** The keys of the selected rows. */
  selected: string[] = [];

  /** Accessible name of the table, not shown. The `label` slot shows a caption instead. */
  label = '';

  /** `single` adds a radio button to each row, `multiple` a checkbox and a "select all" checkbox. */
  selection: TableSelection = 'none';

  /** The `id` of the column the rows are sorted by. Empty: the order of `rows`. */
  sortColumn = '';

  /** The sort order of `sortColumn`. */
  sortDirection: TableSortDirection = 'ascending';

  /**
   * The app sorts `rows` itself (on the server, say): the headers show the sort and fire
   * `ui-sort-change`, but the table keeps the order of `rows`.
   */
  manualSort = false;

  readonly #localize = new LocalizeController(this);
  readonly #slots = new HasSlotController(this, ['label']);
  readonly #id = `ui-table-${++ids}`;
  /** `rows` with their keys, in display order; derived in `willUpdate`. */
  #view: { row: TableRow; key: string }[] = [];

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.#slots.has('label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  #sort(column: TableColumn) {
    const direction: TableSortDirection =
      this.sortColumn === column.id && this.sortDirection === 'ascending'
        ? 'descending'
        : 'ascending';
    const detail = { column: column.id, direction };
    if (
      !this.emit<TableSortChangeDetail>('ui-sort-change', detail, { cancelable: true })
        .defaultPrevented
    ) {
      this.sortColumn = column.id;
      this.sortDirection = direction;
    }
  }

  /** Ask to change the selection with a cancelable event; if cancelled, put the inputs back. */
  #select(selected: string[]) {
    const event = this.emit<TableSelectionChangeDetail>(
      'ui-selection-change',
      { selected },
      { cancelable: true },
    );
    if (!event.defaultPrevented) {
      this.selected = selected;
      return;
    }
    const keys = new Set(this.selected);
    for (const input of this.renderRoot.querySelectorAll('input')) {
      const key = input.dataset.key;
      input.checked = key === undefined ? this.#view.every((v) => keys.has(v.key)) : keys.has(key);
    }
  }

  #toggle(key: string, on: boolean) {
    const others = this.selected.filter((k) => k !== key);
    this.#select(this.selection === 'single' ? [key] : on ? [...others, key] : others);
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const view = this.rows.map((row, i) => ({ row, key: this.rowKey(row, i) }));
    const column = this.columns.find((c) => c.id === this.sortColumn);
    if (column && !this.manualSort) {
      const lang = this.#localize.lang;
      const sign = this.sortDirection === 'descending' ? -1 : 1;
      view.sort((a, b) => {
        const x = valueOf(column, a.row);
        const y = valueOf(column, b.row);
        const order =
          typeof x === 'number' && typeof y === 'number'
            ? x - y
            : String(x ?? '').localeCompare(String(y ?? ''), lang, { numeric: true });
        return order * sign;
      });
    }
    this.#view = view;
  }

  override render() {
    const t = this.#localize;
    const { columns, selection } = this;
    const selected = new Set(this.selected);
    const hasCaption = this.#slots.has('label');
    const all = this.#view.length > 0 && this.#view.every(({ key }) => selected.has(key));
    const some = !all && this.#view.some(({ key }) => selected.has(key));
    const align = (column: TableColumn) =>
      column.align && column.align !== 'start' ? column.align : nothing;
    return html`<div part="body">
      <table aria-label=${hasCaption ? nothing : this.label || nothing}>
        ${
          hasCaption
            ? html`<caption part="label">
                <slot name="label"></slot>
              </caption>`
            : nothing
        }
        <thead>
          <tr part="header">
            ${
              selection === 'none'
                ? nothing
                : html`<th scope="col" class="select">
                    ${
                      selection === 'multiple'
                        ? html`<input
                            type="checkbox"
                            aria-label=${t.term('selectAllRows')}
                            .checked=${all}
                            .indeterminate=${some}
                            @change=${(e: Event) =>
                              this.#select(
                                (e.target as HTMLInputElement).checked
                                  ? this.#view.map((v) => v.key)
                                  : [],
                              )}
                          />`
                        : html`<span class="hidden">${t.term('selectAllRows')}</span>`
                    }
                  </th>`
            }
            ${columns.map((column) => {
              const sorted = this.sortColumn === column.id;
              return html`<th
                scope="col"
                data-align=${align(column)}
                aria-sort=${sorted ? this.sortDirection : nothing}
              >
                ${
                  column.sortable
                    ? html`<button type="button" class="sort" @click=${() => this.#sort(column)}>
                        ${column.header}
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
                            d=${!sorted ? 'm7 9 5-5 5 5M7 15l5 5 5-5' : this.sortDirection === 'ascending' ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'}
                          />
                        </svg>
                      </button>`
                    : column.header
                }
              </th>`;
            })}
          </tr>
        </thead>
        <tbody>
          ${this.#view.map(({ row, key }) => {
            const on = selected.has(key);
            return html`<tr ?data-selected=${on}>
              ${
                selection === 'none'
                  ? nothing
                  : html`<td class="select">
                      <input
                        type=${selection === 'single' ? 'radio' : 'checkbox'}
                        name=${this.#id}
                        data-key=${key}
                        aria-label=${t.term('selectRow', columns[0] ? textOf(columns[0], row) : key)}
                        .checked=${on}
                        @change=${(e: Event) => this.#toggle(key, (e.target as HTMLInputElement).checked)}
                      />
                    </td>`
              }
              ${columns.map((column, i) => {
                const content = column.cell ? column.cell(row) : textOf(column, row);
                return i === 0
                  ? html`<th scope="row" data-align=${align(column)}>${content}</th>`
                  : html`<td data-align=${align(column)}>${content}</td>`;
              })}
            </tr>`;
          })}
        </tbody>
      </table>
    </div>`;
  }
}
