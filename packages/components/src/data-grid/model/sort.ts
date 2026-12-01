/**
 * Sort stage of the row pipeline: stable multi-column sort, and the sort-model reducer used by
 * header clicks.
 *
 * @module
 */
import type { ColumnDef, SortModel } from './types.js';
import { compareValues, getCellValue, getCollator, isEmpty } from './values.js';

/**
 * Returns `rows` sorted by `sort`. Stable: rows that compare equal keep their input order.
 * Empty values (`null`, `undefined`, `NaN`, invalid dates) sort last in both directions.
 * Entries for unknown or unsortable columns are ignored. When nothing applies the input array
 * itself is returned, so the next stage's memo still hits.
 *
 * Each cell value is read once per sorted column before sorting (not once per comparison).
 */
export function sortRows<Row>(
  rows: readonly Row[],
  columns: readonly ColumnDef<Row>[],
  sort: SortModel,
  locale?: string,
): readonly Row[] {
  const byId = new Map(columns.map((c) => [c.id, c]));
  const sorters: { column: ColumnDef<Row>; sign: number; values: unknown[] }[] = [];
  for (const item of sort) {
    const column = byId.get(item.id);
    if (!column || column.sortable === false) continue;
    const values = new Array<unknown>(rows.length);
    for (let i = 0; i < rows.length; i++) values[i] = getCellValue(rows[i] as Row, column);
    sorters.push({ column, sign: item.direction === 'desc' ? -1 : 1, values });
  }
  if (sorters.length === 0 || rows.length < 2) return rows;

  const collator = getCollator(locale);
  const order = new Array<number>(rows.length);
  for (let i = 0; i < rows.length; i++) order[i] = i;

  order.sort((i, j) => {
    for (const { column, sign, values } of sorters) {
      const a = values[i];
      const b = values[j];
      const emptyA = isEmpty(a);
      const emptyB = isEmpty(b);
      if (emptyA || emptyB) {
        if (emptyA && emptyB) continue;
        return emptyA ? 1 : -1;
      }
      const result = column.sortFn
        ? column.sortFn(a, b, rows[i] as Row, rows[j] as Row)
        : compareValues(a, b, collator);
      if (result !== 0) return result * sign;
    }
    return i - j;
  });

  const out = new Array<Row>(rows.length);
  for (let i = 0; i < order.length; i++) out[i] = rows[order[i] as number] as Row;
  return out;
}

/**
 * Next sort model after the user activates a column header.
 *
 * - The column cycles none → ascending → descending → none.
 * - Without `multi`, the column becomes the only sorted column.
 * - With `multi` (Shift+click), the column is added at the end, cycled in place, or removed.
 *
 * Returns the input model unchanged when the column is unsortable or unknown.
 */
export function nextSortModel<Row>(
  sort: SortModel,
  column: ColumnDef<Row> | undefined,
  multi = false,
): SortModel {
  if (!column || column.sortable === false) return sort;
  const current = sort.find((s) => s.id === column.id);
  const next = !current ? 'asc' : current.direction === 'asc' ? 'desc' : null;
  if (!multi) return next ? [{ id: column.id, direction: next }] : [];
  if (!current) return [...sort, { id: column.id, direction: 'asc' }];
  return next
    ? sort.map((s) => (s.id === column.id ? { id: s.id, direction: next } : s))
    : sort.filter((s) => s.id !== column.id);
}
