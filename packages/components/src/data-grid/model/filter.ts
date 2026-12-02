/**
 * Filter stage of the row pipeline. Predicates are compiled once per filter model, then run
 * once per row.
 *
 * @module
 */
import type { ColumnDef, ColumnFilter, FilterModel } from './types.js';
import { getCellValue, toTime } from './values.js';

type Predicate = (value: unknown) => boolean;

const always: Predicate = () => true;
const never: Predicate = () => false;

/** Compiles one built-in filter to a value predicate, or `always` when it filters nothing. */
export function compileFilter(filter: ColumnFilter, locale?: string): Predicate {
  switch (filter.type) {
    case 'text': {
      if (filter.value === '') return always;
      const needle = filter.value.toLocaleLowerCase(locale);
      const op = filter.op ?? 'contains';
      return (value) => {
        if (value == null) return false;
        const text = String(value).toLocaleLowerCase(locale);
        return op === 'contains'
          ? text.includes(needle)
          : op === 'equals'
            ? text === needle
            : op === 'startsWith'
              ? text.startsWith(needle)
              : text.endsWith(needle);
      };
    }
    case 'number': {
      const { min, max } = filter;
      if (min == null && max == null) return always;
      return (value) => {
        const n =
          typeof value === 'number'
            ? value
            : typeof value === 'string' && value.trim() !== ''
              ? Number(value)
              : Number.NaN;
        return !Number.isNaN(n) && (min == null || n >= min) && (max == null || n <= max);
      };
    }
    case 'date': {
      const from = filter.from == null ? null : toTime(filter.from);
      const to = filter.to == null ? null : toTime(filter.to);
      if (from == null && to == null) return always;
      if ((from != null && Number.isNaN(from)) || (to != null && Number.isNaN(to))) return never;
      return (value) => {
        const t = toTime(value);
        return !Number.isNaN(t) && (from == null || t >= from) && (to == null || t <= to);
      };
    }
    case 'set': {
      const values = new Set(filter.values);
      return (value) => values.has(value);
    }
    default:
      // Unknown filter type (for example from a newer client): ignore it rather than hide rows.
      return always;
  }
}

/**
 * Returns the rows that match every filter. Filters on unknown columns are ignored. A column's
 * `filterFn` replaces the built-in predicate. When no filter applies the input array itself is
 * returned, so the next stage's memo still hits.
 */
export function filterRows<Row>(
  rows: readonly Row[],
  columns: readonly ColumnDef<Row>[],
  filters: FilterModel,
  locale?: string,
): readonly Row[] {
  const byId = new Map(columns.map((c) => [c.id, c]));
  const tests: ((row: Row) => boolean)[] = [];
  for (const filter of filters) {
    const column = byId.get(filter.id);
    if (!column) continue;
    if (column.filterFn) {
      const fn = column.filterFn;
      tests.push((row) => fn(getCellValue(row, column), filter, row));
      continue;
    }
    const predicate = compileFilter(filter, locale);
    if (predicate === always) continue;
    tests.push((row) => predicate(getCellValue(row, column)));
  }
  if (tests.length === 0) return rows;
  return rows.filter((row) => tests.every((test) => test(row)));
}
