/**
 * CSV export (TDD §19 feature module, loaded when `exportCsv()` is called). Output follows
 * RFC 4180: CRLF line breaks, and fields holding the delimiter, a quote, CR or LF are quoted
 * with inner quotes doubled.
 *
 * Text that a spreadsheet would run as a formula (starting with `=`, `+`, `-`, `@`, tab or CR)
 * is prefixed with `'` (OWASP "CSV injection"). Numbers, and strings that are only a number
 * such as `-12.5`, are left alone so negative values stay numeric.
 *
 * @module
 */
import type { GridModel } from './grid-model.js';
import type { ColumnDef } from './types.js';
import { getCellValue } from './values.js';

/** Turns a cell value into text for the CSV. */
export type CsvFormatter<Row> = (value: unknown, row: Row, column: ColumnDef<Row>) => string;

/** Options for {@link toCsv} and {@link exportCsv}. */
export interface CsvOptions<Row> {
  /** Field separator. Default `,`. */
  delimiter?: string;
  /** Write the header row (column `header`). Default `true`. */
  header?: boolean;
  /** Start with a UTF-8 byte order mark, so Excel reads non-ASCII text correctly. Default `false`. */
  bom?: boolean;
  /** Per-column formatters by column id. They win over `ColumnDef.format`. */
  formatters?: Readonly<Record<string, CsvFormatter<Row>>>;
  /** Use `ColumnDef.format` when no formatter is given. Default `true`. */
  useColumnFormat?: boolean;
  /** Prefix formula-like text with `'`. Default `true`; turn off only for trusted data. */
  formulaGuard?: boolean;
}

/** Options for {@link exportCsv}. */
export interface GridCsvOptions<Row> extends CsvOptions<Row> {
  /** `visible` (default): visible columns in display order. `all`: every column in definition order. */
  columns?: 'visible' | 'all';
  /** `all` (default): every row in the result, across pages. `page`: current page. `selected`: selected rows. */
  rows?: 'all' | 'page' | 'selected';
}

const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const FORMULA_START = /^[=+\-@\t\r]/;
const NEEDS_QUOTES = /["\r\n]/;

/** Default text for a value: empty for `null`/`undefined`, ISO for dates, `String()` otherwise. */
export function defaultCsvText(value: unknown): string {
  if (value == null) return '';
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString();
  return String(value);
}

/** Prefixes formula-like text with `'`. Plain numbers are returned unchanged. */
export function guardFormula(text: string): string {
  return FORMULA_START.test(text) && !NUMBER.test(text) ? `'${text}` : text;
}

/** Quotes a field when RFC 4180 requires it. */
export function quoteCsvField(text: string, delimiter = ','): string {
  return NEEDS_QUOTES.test(text) || text.includes(delimiter)
    ? `"${text.replaceAll('"', '""')}"`
    : text;
}

/** Serialises `rows` × `columns` to a CSV string. */
export function toCsv<Row>(
  rows: readonly Row[],
  columns: readonly ColumnDef<Row>[],
  options: CsvOptions<Row> = {},
): string {
  const delimiter = options.delimiter ?? ',';
  const guard = options.formulaGuard ?? true;
  const useFormat = options.useColumnFormat ?? true;
  const field = (text: string) => quoteCsvField(guard ? guardFormula(text) : text, delimiter);
  const cells = columns.map((column) => {
    const custom = options.formatters?.[column.id];
    if (custom) return (row: Row) => custom(getCellValue(row, column), row, column);
    const format = useFormat ? column.format : undefined;
    if (format) return (row: Row) => format(getCellValue(row, column), row);
    return (row: Row) => defaultCsvText(getCellValue(row, column));
  });

  const lines: string[] = [];
  if (options.header ?? true) lines.push(columns.map((c) => field(c.header)).join(delimiter));
  for (const row of rows) lines.push(cells.map((cell) => field(cell(row))).join(delimiter));
  return (options.bom ? '﻿' : '') + lines.join('\r\n') + (lines.length ? '\r\n' : '');
}

/**
 * Exports a client-mode grid model: the filtered and sorted rows (all pages by default) and the
 * visible columns in display order. In server mode only loaded rows are available, so fetch the
 * rows from the data source and call {@link toCsv} instead.
 */
export function exportCsv<Row>(model: GridModel<Row>, options: GridCsvOptions<Row> = {}): string {
  const columns = options.columns === 'all' ? model.getColumns() : model.getColumnLayout().all;
  const which = options.rows ?? 'all';
  const rows =
    which === 'selected'
      ? model.getSelectedRows()
      : which === 'page'
        ? (model.getPage().rows.filter((r) => r !== undefined) as Row[])
        : model.getSortedRows();
  return toCsv(rows, columns, options);
}
