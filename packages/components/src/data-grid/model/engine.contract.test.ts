/**
 * Shared GridModel contract (spike S6, TDD §19). `describeGridEngine` runs the same behaviour
 * tests against any {@link GridEngine}; this file runs it for the in-house engine. The spike ran
 * it for an adapter over `@tanstack/table-core` too (see docs/spikes/s6-data-grid-model.md).
 */
import { describe, expect, test, vi } from 'vitest';
import { createGridModel, type GridModelOptions } from './grid-model.js';
import { inHouseEngine, type GridEngine } from './pipeline.js';
import type { ColumnDef } from './types.js';

export interface Person {
  id: string;
  name: string;
  age: number | null;
  joined: string;
  team: string;
  active: boolean;
}

export const people: readonly Person[] = Object.freeze([
  { id: 'a', name: 'Ada', age: 36, joined: '2021-03-01', team: 'core', active: true },
  { id: 'b', name: 'bob', age: 25, joined: '2020-01-15', team: 'web', active: false },
  { id: 'c', name: 'Cleo', age: null, joined: '2022-07-30', team: 'core', active: true },
  { id: 'd', name: 'Dan', age: 25, joined: '2019-11-05', team: 'data', active: true },
  { id: 'e', name: 'Eve', age: 41, joined: '2023-02-14', team: 'web', active: false },
  { id: 'f', name: 'item 10', age: 30, joined: 'not a date', team: 'data', active: true },
  { id: 'g', name: 'item 2', age: 30, joined: '2018-06-20', team: 'core', active: false },
]);

export const personColumns: readonly ColumnDef<Person>[] = [
  { id: 'name', header: 'Name', field: 'name', filter: 'text' },
  {
    id: 'age',
    header: 'Age',
    field: 'age',
    filter: 'number',
    width: 80,
    minWidth: 60,
    maxWidth: 120,
  },
  { id: 'joined', header: 'Joined', field: 'joined', filter: 'date' },
  { id: 'team', header: 'Team', accessor: (p) => p.team.toUpperCase(), filter: 'set' },
  { id: 'active', header: 'Active', field: 'active' },
  { id: 'id', header: 'ID', sortable: false },
];

const ids = (rows: readonly (Person | undefined)[]) => rows.map((r) => r?.id).join('');

export function describeGridEngine(name: string, engine: GridEngine): void {
  const model = (options: Partial<GridModelOptions<Person>> = {}) =>
    createGridModel<Person>({
      columns: personColumns,
      rows: people,
      rowKey: (p) => p.id,
      selection: 'multiple',
      engine,
      locale: 'en',
      ...options,
    });

  describe(`GridModel contract: ${name}`, () => {
    describe('sorting', () => {
      test('cycles a column through ascending, descending and unsorted', () => {
        const m = model();
        m.toggleSort('age');
        expect(m.getState().sort).toEqual([{ id: 'age', direction: 'asc' }]);
        // Ties (b, d at 25; f, g at 30) keep source order; null sorts last.
        expect(ids(m.getSortedRows())).toBe('bdfgaec');
        m.toggleSort('age');
        expect(ids(m.getSortedRows())).toBe('eafgbdc');
        m.toggleSort('age');
        expect(m.getState().sort).toEqual([]);
        expect(ids(m.getSortedRows())).toBe('abcdefg');
      });

      test('sorts strings with the locale collator, numerically and case-insensitively', () => {
        const m = model();
        m.setSort([{ id: 'name', direction: 'asc' }]);
        expect(m.getSortedRows().map((p) => p.name)).toEqual([
          'Ada',
          'bob',
          'Cleo',
          'Dan',
          'Eve',
          'item 2',
          'item 10',
        ]);
      });

      test('sorts booleans and accessor values', () => {
        const m = model();
        m.setSort([
          { id: 'active', direction: 'asc' },
          { id: 'team', direction: 'desc' },
        ]);
        expect(ids(m.getSortedRows())).toBe('begdfac');
      });

      test('multi-sort: Shift adds columns, cycles them in place and removes them', () => {
        const m = model();
        m.toggleSort('age');
        m.toggleSort('name', true);
        expect(m.getState().sort).toEqual([
          { id: 'age', direction: 'asc' },
          { id: 'name', direction: 'asc' },
        ]);
        expect(ids(m.getSortedRows())).toBe('bdgfaec');
        // Age ties are now ordered by name descending: Dan before bob, "item 10" before "item 2".
        m.toggleSort('name', true);
        expect(ids(m.getSortedRows())).toBe('dbfgaec');
        expect(m.getState().sort[1]).toEqual({ id: 'name', direction: 'desc' });
        m.toggleSort('name', true);
        expect(m.getState().sort).toEqual([{ id: 'age', direction: 'asc' }]);
        // A plain click on a sorted column of a multi-sort makes it the only sort.
        m.toggleSort('name', true);
        m.toggleSort('age');
        expect(m.getState().sort).toEqual([{ id: 'age', direction: 'desc' }]);
      });

      test('ignores unsortable and unknown columns', () => {
        const m = model();
        m.toggleSort('id');
        m.toggleSort('nope');
        expect(m.getState().sort).toEqual([]);
        m.setSort([
          { id: 'id', direction: 'desc' },
          { id: 'nope', direction: 'asc' },
        ]);
        expect(m.getSortedRows()).toBe(m.getFilteredRows());
      });

      test('uses a column sortFn', () => {
        const byLength = vi.fn((a: unknown, b: unknown) => String(a).length - String(b).length);
        const columns = personColumns.map((c) =>
          c.id === 'name' ? { ...c, sortFn: byLength } : c,
        );
        const m = model({ columns });
        m.setSort([{ id: 'name', direction: 'desc' }]);
        expect(
          m
            .getSortedRows()
            .map((p) => p.name)
            .slice(0, 2),
        ).toEqual(['item 10', 'item 2']);
        expect(byLength).toHaveBeenCalled();
      });
    });

    describe('filtering', () => {
      test('text filter: case-insensitive contains, equals, startsWith, endsWith', () => {
        const m = model();
        m.setFilter({ id: 'name', type: 'text', value: 'E' });
        expect(ids(m.getSortedRows())).toBe('cefg');
        m.setFilter({ id: 'name', type: 'text', value: 'BOB', op: 'equals' });
        expect(ids(m.getSortedRows())).toBe('b');
        m.setFilter({ id: 'name', type: 'text', value: 'item', op: 'startsWith' });
        expect(ids(m.getSortedRows())).toBe('fg');
        m.setFilter({ id: 'name', type: 'text', value: 'o', op: 'endsWith' });
        expect(ids(m.getSortedRows())).toBe('c');
        m.setFilter({ id: 'name', type: 'text', value: '' });
        expect(m.getFilteredRows()).toBe(people);
      });

      test('text filter does not match empty cells', () => {
        const m = model();
        m.setFilter({ id: 'age', type: 'text', value: '' });
        expect(m.getFilteredRows()).toHaveLength(7);
        m.setFilter({ id: 'age', type: 'text', value: '2' });
        expect(ids(m.getSortedRows())).toBe('bd');
      });

      test('number filter: inclusive bounds, empty cells excluded', () => {
        const m = model();
        m.setFilter({ id: 'age', type: 'number', min: 25, max: 30 });
        expect(ids(m.getSortedRows())).toBe('bdfg');
        m.setFilter({ id: 'age', type: 'number', min: 40 });
        expect(ids(m.getSortedRows())).toBe('e');
        m.setFilter({ id: 'age', type: 'number' });
        expect(m.getFilteredRows()).toHaveLength(7);
      });

      test('date filter: inclusive bounds, invalid dates excluded', () => {
        const m = model();
        m.setFilter({ id: 'joined', type: 'date', from: '2020-01-15', to: new Date('2022-07-30') });
        expect(ids(m.getSortedRows())).toBe('abc');
        m.setFilter({ id: 'joined', type: 'date', to: Date.parse('2019-12-31') });
        expect(ids(m.getSortedRows())).toBe('dg');
        m.setFilter({ id: 'joined', type: 'date', from: 'garbage' });
        expect(m.getSortedRows()).toHaveLength(0);
      });

      test('set filter matches accessor values; an empty set matches nothing', () => {
        const m = model();
        m.setFilter({ id: 'team', type: 'set', values: ['CORE', 'DATA'] });
        expect(ids(m.getSortedRows())).toBe('acdfg');
        m.setFilter({ id: 'team', type: 'set', values: [] });
        expect(m.getSortedRows()).toHaveLength(0);
      });

      test('combines filters with AND and ignores unknown columns', () => {
        const m = model();
        m.setFilters([
          { id: 'team', type: 'set', values: ['CORE'] },
          { id: 'age', type: 'number', min: 30 },
          { id: 'nope', type: 'text', value: 'x' },
        ]);
        expect(ids(m.getSortedRows())).toBe('ag');
        m.removeFilter('age');
        expect(ids(m.getSortedRows())).toBe('acg');
      });

      test('uses a column filterFn', () => {
        const filterFn = vi.fn((value: unknown) => value === 'web');
        const columns = personColumns.map((c) =>
          c.id === 'team' ? { ...c, accessor: undefined, field: 'team' as const, filterFn } : c,
        );
        const m = model({ columns });
        m.setFilter({ id: 'team', type: 'text', value: 'ignored' });
        expect(ids(m.getSortedRows())).toBe('be');
        expect(filterFn).toHaveBeenCalledWith(
          'web',
          { id: 'team', type: 'text', value: 'ignored' },
          people[1],
        );
      });

      test('filters then sorts', () => {
        const m = model();
        m.setFilter({ id: 'team', type: 'set', values: ['WEB', 'DATA'] });
        m.setSort([{ id: 'age', direction: 'desc' }]);
        expect(ids(m.getSortedRows())).toBe('efbd');
      });
    });

    describe('selection', () => {
      test('toggles rows by key; survives sorting and filtering', () => {
        const m = model();
        m.toggleRowSelected('b');
        m.toggleRowSelected('e');
        m.setSort([{ id: 'age', direction: 'desc' }]);
        expect(ids(m.getSelectedRows())).toBe('eb');
        m.setFilter({ id: 'team', type: 'set', values: ['CORE'] });
        expect(m.getSelectedRows()).toEqual([]);
        expect(m.getSelectedCount()).toBe(2);
        m.toggleRowSelected('b', false);
        expect(m.isSelected('b')).toBe(false);
      });

      test('select all takes the filtered rows; header state follows', () => {
        const m = model();
        expect(m.getSelectAllState()).toBe('none');
        m.setFilter({ id: 'team', type: 'set', values: ['WEB'] });
        m.selectAll();
        expect(m.getSelectAllState()).toBe('all');
        m.removeFilter('team');
        expect(m.getSelectAllState()).toBe('some');
        expect(ids(m.getSelectedRows())).toBe('be');
        m.clearSelection();
        expect(m.getSelectedCount()).toBe(0);
      });

      test('single mode keeps one row; none mode ignores selection', () => {
        const single = model({ selection: 'single' });
        single.toggleRowSelected('a');
        single.toggleRowSelected('c');
        single.selectAll();
        expect(ids(single.getSelectedRows())).toBe('c');
        single.toggleRowSelected('c');
        expect(single.getSelectedCount()).toBe(0);
        const none = model({ selection: 'none' });
        none.toggleRowSelected('a');
        expect(none.getSelectedCount()).toBe(0);
      });
    });

    describe('pagination and window', () => {
      test('pages the processed rows and clamps the page index', () => {
        const m = model({ initialState: { pagination: { pageIndex: 0, pageSize: 3 } } });
        m.setSort([{ id: 'name', direction: 'asc' }]);
        expect(m.getPageCount()).toBe(3);
        expect(ids(m.getPage().rows)).toBe('abc');
        m.setPageIndex(2);
        expect(m.getPage()).toMatchObject({ start: 6, pageIndex: 2 });
        expect(ids(m.getPage().rows)).toBe('f');
        expect(m.getRowCount()).toBe(1);
        expect(m.getRow(0)?.id).toBe('f');
        m.setPageIndex(99);
        expect(m.getState().pagination?.pageIndex).toBe(2);
      });

      test('goes back to page 0 when sort or filters change', () => {
        const m = model({ initialState: { pagination: { pageIndex: 2, pageSize: 2 } } });
        m.toggleSort('age');
        expect(m.getState().pagination?.pageIndex).toBe(0);
        m.setPageIndex(1);
        m.setFilter({ id: 'age', type: 'number', min: 0 });
        expect(m.getState().pagination?.pageIndex).toBe(0);
      });

      test('changing the page size keeps the first row of the page', () => {
        const m = model({ initialState: { pagination: { pageIndex: 2, pageSize: 2 } } });
        m.setPageSize(3);
        expect(m.getState().pagination).toEqual({ pageIndex: 1, pageSize: 3 });
      });

      test('the window is the viewport slice of the page', () => {
        const m = model();
        m.setViewport({ start: 2, end: 5 });
        expect(m.getWindow()).toMatchObject({ start: 2, end: 5 });
        expect(ids(m.getWindow().rows)).toBe('cde');
        m.setViewport({ start: 5, end: 50 });
        expect(ids(m.getWindow().rows)).toBe('fg');
      });
    });

    describe('columns', () => {
      test('order, visibility and pinning (definition and state)', () => {
        const columns = personColumns.map((c) =>
          c.id === 'id' ? { ...c, pinned: 'start' as const } : c,
        );
        const m = model({ columns });
        const layoutIds = () => {
          const l = m.getColumnLayout();
          return [l.start, l.center, l.end]
            .map((part) => part.map((c) => c.id).join(','))
            .join(' | ');
        };
        expect(layoutIds()).toBe('id | name,age,joined,team,active | ');
        m.moveColumn('team', 0);
        m.setColumnPinned('active', 'end');
        m.setColumnVisible('joined', false);
        expect(layoutIds()).toBe('id | team,name,age | active');
        m.setColumnPinned('id', false);
        m.setColumnVisible('joined', true);
        expect(m.getColumnLayout().all.map((c) => c.id)).toEqual([
          'team',
          'name',
          'age',
          'joined',
          'id',
          'active',
        ]);
      });

      test('widths are clamped to the definition limits', () => {
        const m = model();
        expect(m.getColumnWidth('age')).toBe(80);
        m.setColumnWidth('age', 500);
        expect(m.getColumnWidth('age')).toBe(120);
        m.setColumnWidth('age', 10);
        expect(m.getColumnWidth('age')).toBe(60);
        expect(m.getColumnWidth('name')).toBe(150);
      });
    });

    describe('memoisation', () => {
      test('selection, viewport and page changes do not re-run filter or sort', () => {
        const sortFn = vi.fn((a: unknown, b: unknown) => Number(a) - Number(b));
        const columns = personColumns.map((c) => (c.id === 'age' ? { ...c, sortFn } : c));
        const m = model({ columns });
        m.setFilter({ id: 'age', type: 'number', min: 1 });
        m.setSort([{ id: 'age', direction: 'asc' }]);
        const filtered = m.getFilteredRows();
        const sorted = m.getSortedRows();
        const calls = sortFn.mock.calls.length;
        m.toggleRowSelected('a');
        m.setViewport({ start: 0, end: 2 });
        m.setPagination({ pageIndex: 0, pageSize: 2 });
        m.setColumnWidth('age', 100);
        expect(m.getFilteredRows()).toBe(filtered);
        expect(m.getSortedRows()).toBe(sorted);
        expect(sortFn.mock.calls.length).toBe(calls);
      });

      test('a sort change re-sorts without re-filtering', () => {
        const m = model();
        m.setFilter({ id: 'age', type: 'number', min: 1 });
        const filtered = m.getFilteredRows();
        m.toggleSort('name');
        expect(m.getFilteredRows()).toBe(filtered);
      });
    });

    test('pipeline handles 100,000 rows', () => {
      const rows = Array.from({ length: 100_000 }, (_, i) => ({
        ...people[i % people.length]!,
        id: String(i),
        age: (i * 7919) % 100,
      }));
      const m = model({ rows });
      m.setFilter({ id: 'age', type: 'number', min: 50 });
      m.setSort([
        { id: 'age', direction: 'desc' },
        { id: 'name', direction: 'asc' },
      ]);
      const sorted = m.getSortedRows();
      expect(sorted).toHaveLength(50_000);
      expect(sorted[0]!.age).toBe(99);
      expect(sorted.at(-1)!.age).toBe(50);
      for (let i = 1; i < sorted.length; i++)
        expect(sorted[i - 1]!.age! >= sorted[i]!.age!).toBe(true);
    });
  });
}

describeGridEngine('in-house', inHouseEngine);
