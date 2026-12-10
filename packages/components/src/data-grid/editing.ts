// Inline editing of ui-data-grid cells (TDD §19 feature "Inline editing", loaded when a column
// is `editable`). The grid imports this module on demand. It renders the editor of one cell,
// reads the edited value back and writes a committed value into the row; the grid owns which
// cell is being edited, the keyboard and the cancelable `ui-cell-edit-commit`.
import { html, nothing, type TemplateResult } from 'lit';

import type { ColumnDef } from './model/index.js';

/**
 * The editor of a cell: a native text input, or a number input when the value is a number.
 * It has the class `e`; `label` is its accessible name (the column header).
 */
export function editor(value: unknown, label: string): TemplateResult {
  const number = typeof value === 'number';
  return html`<input
    class="e"
    type=${number ? 'number' : 'text'}
    step=${number ? 'any' : nothing}
    aria-label=${label}
    .value=${value == null ? '' : String(value)}
  />`;
}

/** The editor's value: a number (or `null` when empty) when the old value was a number, else text. */
export function readValue(input: HTMLInputElement, old: unknown): unknown {
  if (typeof old !== 'number') return input.value;
  return input.value === '' ? null : input.valueAsNumber;
}

/**
 * Writes a committed value into `row` (`row[field]`, else `row[id]`). A column with only an
 * `accessor` has nowhere to write: it returns `false` and the app stores the value from the
 * event.
 */
export function writeValue<Row>(row: Row, def: ColumnDef<Row>, value: unknown): boolean {
  if (def.accessor && !def.field) return false;
  (row as Record<string, unknown>)[String(def.field ?? def.id)] = value;
  return true;
}
