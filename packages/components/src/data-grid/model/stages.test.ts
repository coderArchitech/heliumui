/**
 * Pure pipeline helpers (TDD §19, P2-01): selection reducers, value helpers, the memo, paging
 * and clamping, column helpers and CSV export.
 */
import { describe, expect, test, vi } from 'vitest';
import { columnWidth, columnWindow, moveColumn, moveColumnTo } from './columns.js';
import { defaultCsvText, exportCsv, guardFormula, quoteCsvField, toCsv } from './csv.js';
import { personColumns, people, type Person } from './engine.contract.test.js';
import { compileFilter } from './filter.js';
import { createGridModel } from './grid-model.js';
import { clampRange, memo, pageRange } from './pipeline.js';
import { NO_SELECTION, isKeySelected, selectKey, selectedCount } from './selection.js';
import type { ColumnFilter } from './types.js';
import { compareValues, getCellValue, getCollator, isEmpty, toTime } from './values.js';

describe('selection reducers', () => {
  test('multiple: some and all forms add and remove keys', () => {
    const one = selectKey(NO_SELECTION, 'multiple', 'a');
    expect(isKeySelected(one, 'a')).toBe(true);
    expect(selectKey(one, 'multiple', 'a', true)).toBe(one);
    const none = selectKey(one, 'multiple', 'a');
    expect(selectedCount(none, 10)).toBe(0);
    const all = { mode: 'all' as const, except: new Set<string>() };
    const minusB = selectKey(all, 'multiple', 'b', false);
    expect(isKeySelected(minusB, 'b')).toBe(false);
    expect(selectedCount(minusB, 10)).toBe(9);
    expect(isKeySelected(selectKey(minusB, 'multiple', 'b', true), 'b')).toBe(true);
    expect(selectedCount({ mode: 'all', except: new Set(['a', 'b']) }, 1)).toBe(0);
  });

  test('single replaces the selection; none never changes it', () => {
    const a = selectKey(NO_SELECTION, 'single', 'a');
    const b = selectKey(a, 'single', 'b');
    expect(b).toEqual({ mode: 'some', keys: new Set(['b']) });
    expect(selectKey(b, 'single', 'b', false)).toBe(NO_SELECTION);
    expect(selectKey(NO_SELECTION, 'none', 'a')).toBe(NO_SELECTION);
  });
});

describe('values', () => {
  test('getCellValue reads accessor, field, then id; null rows give undefined', () => {
    const row = { id: 'x', other: 2 };
    expect(getCellValue(row, { id: 'id', header: '' })).toBe('x');
    expect(getCellValue(row, { id: 'v', header: '', field: 'other' })).toBe(2);
    expect(getCellValue(row, { id: 'v', header: '', accessor: (r) => r.other * 2 })).toBe(4);
    expect(getCellValue(null as unknown as typeof row, { id: 'id', header: '' })).toBeUndefined();
  });

  test('toTime, isEmpty and compareValues', () => {
    expect(toTime(new Date(5))).toBe(5);
    expect(toTime(7)).toBe(7);
    expect(toTime('')).toBeNaN();
    expect(toTime({})).toBeNaN();
    expect(isEmpty(new Date('x'))).toBe(true);
    expect(isEmpty(Number.NaN)).toBe(true);
    expect(isEmpty(0)).toBe(false);
    const collator = getCollator();
    expect(getCollator()).toBe(collator);
    expect(compareValues(new Date(1), new Date(2), collator)).toBeLessThan(0);
    expect(compareValues(2n, 1n, collator)).toBe(1);
    expect(compareValues(1, 1, collator)).toBe(0);
    expect(compareValues(1, 'a', collator)).toBeLessThan(0);
  });
});

describe('pipeline helpers', () => {
  test('memo recomputes only when an argument changes identity', () => {
    const fn = vi.fn((a: object, b: number) => ({ a, b }));
    const m = memo(fn);
    const a = {};
    const first = m(a, 1);
    expect(m(a, 1)).toBe(first);
    expect(m({}, 1)).not.toBe(first);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  test('pageRange clamps the page and size; clampRange clamps the viewport', () => {
    expect(pageRange(10, null)).toEqual({ start: 0, end: 10, pageIndex: 0, pageCount: 1 });
    expect(pageRange(10, { pageIndex: 9, pageSize: 4 })).toEqual({
      start: 8,
      end: 10,
      pageIndex: 2,
      pageCount: 3,
    });
    expect(pageRange(0, { pageIndex: -1, pageSize: 0 })).toEqual({
      start: 0,
      end: 0,
      pageIndex: 0,
      pageCount: 1,
    });
    expect(clampRange(null, 5)).toEqual({ start: 0, end: 5 });
    expect(clampRange({ start: -2, end: 2.5 }, 5)).toEqual({ start: 0, end: 3 });
    expect(clampRange({ start: 9, end: 1 }, 5)).toEqual({ start: 5, end: 5 });
  });

  test('compileFilter ignores unknown filter types and rejects invalid date bounds', () => {
    const unknown = { id: 'x', type: 'regex' } as unknown as ColumnFilter;
    expect(compileFilter(unknown)(1)).toBe(true);
    expect(compileFilter({ id: 'x', type: 'date', from: 'nope' })('2020-01-01')).toBe(false);
    expect(compileFilter({ id: 'x', type: 'number', min: 1 })('2')).toBe(true);
    expect(compileFilter({ id: 'x', type: 'number', min: 1 })(' ')).toBe(false);
  });
});

describe('column helpers', () => {
  test('columnWidth clamps; moveColumn ignores unknown ids and clamps the index', () => {
    expect(columnWidth({ id: 'a', header: '', minWidth: 90 }, { a: 10 })).toBe(90);
    expect(moveColumn(personColumns, [], 'nope', 0)).toEqual([]);
    expect(moveColumn(personColumns, [], 'name', 99).at(-1)).toBe('name');
  });

  test('moveColumnTo takes the place of the target, in either direction', () => {
    const ids = personColumns.map((c) => c.id);
    const [a, b, c] = ids;
    const forward = moveColumnTo(personColumns, [], a!, b!);
    expect(forward.slice(0, 2)).toEqual([b, a]);
    const back = moveColumnTo(personColumns, [], c!, a!);
    expect(back.slice(0, 3)).toEqual([c, a, b]);
    const order = [b!];
    expect(moveColumnTo(personColumns, order, 'nope', a!)).toBe(order);
    expect(moveColumnTo(personColumns, order, a!, 'nope')).toBe(order);
  });
});

describe('columnWindow', () => {
  const widths = Array.from({ length: 40 }, () => 100);

  test('renders every column up to the threshold', () => {
    expect(columnWindow([100, 100], 500, 100)).toEqual({ start: 0, end: 2, before: 0, after: 0 });
  });

  test('windows the columns in view plus the overscan, with the widths around them', () => {
    expect(columnWindow(widths, 1050, 300)).toEqual({
      start: 8,
      end: 16,
      before: 800,
      after: 2400,
    });
    expect(columnWindow(widths, 0, 250, 30, 0)).toEqual({
      start: 0,
      end: 3,
      before: 0,
      after: 3700,
    });
    expect(columnWindow(widths, 99_999, 300, 30, 0)).toMatchObject({ start: 39, end: 40 });
  });

  test('an unmeasured viewport renders the first 1,000 px', () => {
    expect(columnWindow(widths, -5, 0, 30, 0)).toMatchObject({ start: 0, end: 10 });
  });
});

describe('CSV export', () => {
  test('quotes, guards formulas and keeps plain numbers', () => {
    expect(quoteCsvField('a,b')).toBe('"a,b"');
    expect(quoteCsvField('say "hi"')).toBe('"say ""hi"""');
    expect(quoteCsvField('a;b', ';')).toBe('"a;b"');
    expect(guardFormula('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(guardFormula('-12.5')).toBe('-12.5');
    expect(defaultCsvText(null)).toBe('');
    expect(defaultCsvText(new Date('x'))).toBe('');
    expect(defaultCsvText(new Date(0))).toBe('1970-01-01T00:00:00.000Z');
  });

  test('toCsv uses formatters, column format and options', () => {
    const rows = [{ id: '1', name: '=cmd', n: 2 }];
    const columns = [
      { id: 'name', header: 'Name' },
      { id: 'n', header: 'N', format: (v: unknown) => `#${String(v)}` },
    ];
    expect(toCsv(rows, columns)).toBe("Name,N\r\n'=cmd,#2\r\n");
    expect(
      toCsv(rows, columns, {
        header: false,
        bom: true,
        delimiter: ';',
        formulaGuard: false,
        useColumnFormat: false,
        formatters: { name: (v) => `[${String(v)}]` },
      }),
    ).toBe('﻿[=cmd];2\r\n');
    expect(toCsv([], columns, { header: false })).toBe('');
  });

  test('exportCsv takes all rows, the page or the selection', () => {
    const m = createGridModel<Person>({
      columns: personColumns,
      rows: people,
      rowKey: (p) => p.id,
      selection: 'multiple',
      initialState: { pagination: { pageIndex: 0, pageSize: 2 } },
    });
    m.toggleRowSelected('c');
    const lines = (csv: string) => csv.trimEnd().split('\r\n').length;
    expect(lines(exportCsv(m))).toBe(8);
    expect(lines(exportCsv(m, { rows: 'page' }))).toBe(3);
    expect(exportCsv(m, { rows: 'selected', columns: 'all', header: false })).toContain('Cleo');
  });
});
