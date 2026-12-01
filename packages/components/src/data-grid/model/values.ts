/**
 * Cell value access and comparison shared by the sort, filter and export stages.
 *
 * @module
 */
import type { ColumnDef } from './types.js';

/**
 * Reads a cell value: `accessor(row)`, else `row[field]`, else `row[id]`.
 */
export function getCellValue<Row>(row: Row, column: ColumnDef<Row>): unknown {
  if (column.accessor) return column.accessor(row);
  const key = (column.field ?? column.id) as keyof Row;
  return row == null ? undefined : row[key];
}

/**
 * Converts a date-like value (Date, epoch milliseconds or a parseable string) to epoch
 * milliseconds, or `NaN`.
 */
export function toTime(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value !== '') return Date.parse(value);
  return Number.NaN;
}

const collators = new Map<string, Intl.Collator>();

/**
 * Cached `Intl.Collator` per locale, with numeric collation and the locale's default
 * sensitivity. Created on first use, never at import time (SSR-safe).
 */
export function getCollator(locale?: string): Intl.Collator {
  const key = locale ?? '';
  let collator = collators.get(key);
  if (!collator) {
    collator = new Intl.Collator(locale, { numeric: true });
    collators.set(key, collator);
  }
  return collator;
}

/** `true` for `null`, `undefined`, `NaN` and invalid dates: these sort last in both directions. */
export function isEmpty(value: unknown): boolean {
  return (
    value == null ||
    (typeof value === 'number' && Number.isNaN(value)) ||
    (value instanceof Date && Number.isNaN(value.getTime()))
  );
}

/**
 * Default ascending comparison of two non-empty values: numbers, bigints, booleans and dates by
 * value, everything else as strings with the locale collator (numeric, so "item 2" < "item 10").
 */
export function compareValues(a: unknown, b: unknown, collator: Intl.Collator): number {
  const ta = typeof a;
  if (ta === typeof b) {
    if (ta === 'number' || ta === 'bigint' || ta === 'boolean') {
      return (a as number) < (b as number) ? -1 : (a as number) > (b as number) ? 1 : 0;
    }
    if (ta === 'string') return collator.compare(a as string, b as string);
    if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  }
  return collator.compare(String(a), String(b));
}
