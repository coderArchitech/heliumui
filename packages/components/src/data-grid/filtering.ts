// The filter row of ui-data-grid (TDD §19 feature "Filtering", loaded when a column has
// `filter`). The grid imports this module on demand, so grids without filters never load it.
// It renders the controls of one filter cell and reads a filter back from them; the grid owns
// the state, the event and the keyboard.
import { html, nothing, type TemplateResult } from 'lit';
import type { LocalizeController } from '@heliumui/core/localize';

import {
  compareValues,
  getCellValue,
  getCollator,
  type ColumnDef,
  type ColumnFilter,
} from './model/index.js';

/** Most values a set filter lists. */
const SET_LIMIT = 200;

/** Distinct values per `rows` array and column id, sorted. */
const distinct = new WeakMap<readonly unknown[], Map<string, unknown[]>>();

/** The values a set filter offers for `def`: the column's distinct values, sorted, at most 200. */
export function setValues<Row>(def: ColumnDef<Row>, rows: readonly Row[]): unknown[] {
  let byColumn = distinct.get(rows);
  if (!byColumn) distinct.set(rows, (byColumn = new Map()));
  let values = byColumn.get(def.id);
  if (!values) {
    const seen = new Set<unknown>();
    for (const row of rows) {
      const value = getCellValue(row, def);
      if (value != null && value !== '') seen.add(value);
      if (seen.size > SET_LIMIT) break;
    }
    const collator = getCollator();
    values = [...seen].slice(0, SET_LIMIT).sort((a, b) => compareValues(a, b, collator));
    byColumn.set(def.id, values);
  }
  return values;
}

export interface FilterCellOptions<Row> {
  def: ColumnDef<Row>;
  filter: ColumnFilter | undefined;
  rows: readonly Row[];
  localize: LocalizeController;
  /** `tabindex` of the controls: 0 while the cell is being edited, else -1. */
  tab: number;
}

/** The controls of one filter cell. Every control has the class `f`. */
export function filterControls<Row>(o: FilterCellOptions<Row>): TemplateResult | typeof nothing {
  const { def, filter, tab, localize: t } = o;
  const name = t.term('filterColumn', def.header);
  const range = (type: 'number' | 'date', low: unknown, high: unknown) => html`
    <input
      class="f"
      type=${type}
      step=${type === 'number' ? 'any' : nothing}
      data-b="low"
      tabindex=${tab}
      aria-label="${name} (${t.term('filterFrom')})"
      placeholder=${t.term('filterFrom')}
      .value=${low == null ? '' : String(low)}
    /><input
      class="f"
      type=${type}
      step=${type === 'number' ? 'any' : nothing}
      data-b="high"
      tabindex=${tab}
      aria-label="${name} (${t.term('filterTo')})"
      placeholder=${t.term('filterTo')}
      .value=${high == null ? '' : String(high)}
    />
  `;
  switch (def.filter) {
    case 'text':
      return html`<input
        class="f"
        type="search"
        tabindex=${tab}
        aria-label=${name}
        .value=${filter?.type === 'text' ? filter.value : ''}
      />`;
    case 'number':
      return filter?.type === 'number'
        ? range('number', filter.min, filter.max)
        : range('number', '', '');
    case 'date':
      return filter?.type === 'date'
        ? range('date', isoDate(filter.from), isoDate(filter.to))
        : range('date', '', '');
    case 'set': {
      const values = setValues(def, o.rows);
      const chosen = filter?.type === 'set' ? filter.values : undefined;
      const index = chosen?.length === 1 ? values.indexOf(chosen[0]) : -1;
      // A set chosen from code that the list cannot show is kept as one extra option.
      const other = chosen && index < 0;
      const value = other ? 'm' : index < 0 ? '' : String(index);
      const label = (v: unknown) => (def.format ? def.format(v, undefined as never) : String(v));
      return html`<select class="f" tabindex=${tab} aria-label=${name} .value=${value}>
        <option value="" ?selected=${value === ''}>${t.term('filterAll')}</option>
        ${other ? html`<option value="m" selected>${chosen.map(label).join(', ')}</option>` : nothing}
        ${values.map(
          (v, i) => html`<option value=${i} ?selected=${value === String(i)}>${label(v)}</option>`,
        )}
      </select>`;
    }
    default:
      return nothing;
  }
}

/** Puts the controls in `cell` back to `filter` (after a cancelled `ui-filter-change`). */
export function writeFilter<Row>(
  def: ColumnDef<Row>,
  cell: HTMLElement,
  filter: ColumnFilter | undefined,
  rows: readonly Row[],
): void {
  const [a, b] = cell.querySelectorAll<HTMLInputElement & HTMLSelectElement>('.f');
  const text = (v: unknown) => (v == null ? '' : String(v));
  if (def.filter === 'text') a!.value = filter?.type === 'text' ? filter.value : '';
  else if (def.filter === 'number') {
    a!.value = text(filter?.type === 'number' ? filter.min : '');
    b!.value = text(filter?.type === 'number' ? filter.max : '');
  } else if (def.filter === 'date') {
    a!.value = filter?.type === 'date' ? isoDate(filter.from) : '';
    b!.value = filter?.type === 'date' ? isoDate(filter.to) : '';
  } else if (def.filter === 'set') {
    const values = filter?.type === 'set' ? filter.values : [];
    const index = values.length === 1 ? setValues(def, rows).indexOf(values[0]) : -1;
    a!.value = !filter ? '' : index < 0 ? 'm' : String(index);
  }
}

/** `YYYY-MM-DD` for a date input, from an ISO string, epoch milliseconds or a `Date`. */
function isoDate(value: string | number | Date | undefined): string {
  if (value === undefined || value === '') return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

/** The filter the controls in `cell` describe, or `undefined` when they keep every row. */
export function readFilter<Row>(
  def: ColumnDef<Row>,
  cell: HTMLElement,
  rows: readonly Row[],
  current: ColumnFilter | undefined,
): ColumnFilter | undefined {
  const id = def.id;
  const control = (b?: string) =>
    cell.querySelector<HTMLInputElement & HTMLSelectElement>(b ? `.f[data-b="${b}"]` : '.f')!;
  switch (def.filter) {
    case 'text': {
      const value = control().value;
      return value ? { id, type: 'text', value } : undefined;
    }
    case 'number': {
      const bound = (b: string) => {
        const n = control(b).valueAsNumber;
        return Number.isNaN(n) ? undefined : n;
      };
      const min = bound('low');
      const max = bound('high');
      return min === undefined && max === undefined ? undefined : { id, type: 'number', min, max };
    }
    case 'date': {
      const from = control('low').value || undefined;
      const to = control('high').value || undefined;
      return from || to ? { id, type: 'date', from, to } : undefined;
    }
    case 'set': {
      const value = control().value;
      if (value === 'm') return current;
      return value === ''
        ? undefined
        : { id, type: 'set', values: [setValues(def, rows)[Number(value)]] };
    }
    default:
      return undefined;
  }
}
