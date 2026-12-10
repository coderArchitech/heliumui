/**
 * GridModel behaviour beyond the engine contract (TDD §19, P2-01): state updates and
 * listeners, data replacement, selection modes, column helpers and server mode.
 */
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { personColumns, people, type Person } from './engine.contract.test.js';
import { createGridModel, createGridState, type GridModelOptions } from './grid-model.js';
import type { ServerDataSource, ServerRowRequest } from './types.js';

const ids = (rows: readonly (Person | undefined)[]) => rows.map((r) => r?.id ?? '-').join('');

const model = (options: Partial<GridModelOptions<Person>> = {}) =>
  createGridModel<Person>({
    columns: personColumns,
    rows: people,
    rowKey: (p) => p.id,
    selection: 'multiple',
    locale: 'en',
    ...options,
  });

describe('GridModel state', () => {
  test('createGridState gives frozen defaults with the patch merged in', () => {
    const state = createGridState({ sort: [{ id: 'name', direction: 'asc' }] });
    expect(Object.isFrozen(state)).toBe(true);
    expect(state.sort).toEqual([{ id: 'name', direction: 'asc' }]);
    expect(state).toMatchObject({ filters: [], pagination: null, viewport: null });
  });

  test('setState notifies listeners; a patch that keeps every identity does nothing', () => {
    const m = model();
    const listener = vi.fn();
    const off = m.subscribe(listener);
    const state = m.getState();
    m.setState({ sort: state.sort, filters: state.filters });
    expect(listener).not.toHaveBeenCalled();
    expect(m.getState()).toBe(state);
    m.setState((s) => ({ sort: [...s.sort, { id: 'age', direction: 'desc' as const }] }));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(m);
    off();
    m.setSort([]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  test('setRows and setColumns replace the data and keep the memo when unchanged', () => {
    const m = model();
    const listener = vi.fn();
    m.subscribe(listener);
    m.setRows(people);
    m.setColumns(m.getColumns());
    expect(listener).not.toHaveBeenCalled();
    m.setRows(people.slice(0, 2));
    expect(m.getRows()).toHaveLength(2);
    expect(m.getTotalRowCount()).toBe(2);
    m.setColumns(personColumns.slice(0, 2));
    expect(m.getColumn('name')?.header).toBe('Name');
    expect(m.getColumn('team')).toBeUndefined();
    expect(m.getColumnWidth('team')).toBeUndefined();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  test('getRow is bounded by the page', () => {
    const m = model({ initialState: { pagination: { pageIndex: 1, pageSize: 3 } } });
    expect(m.getRow(-1)).toBeUndefined();
    expect(m.getRow(0)?.id).toBe('d');
    expect(m.getRow(3)).toBeUndefined();
    m.setPagination(null);
    expect(m.getRowCount()).toBe(7);
    m.setPageIndex(3);
    expect(m.getState().pagination).toBeNull();
  });

  test('setPageSize turns pagination on and an unchanged viewport is ignored', () => {
    const m = model();
    m.setPageSize(2.7);
    expect(m.getState().pagination).toEqual({ pageIndex: 0, pageSize: 2 });
    m.setViewport({ start: 0, end: 2 });
    const state = m.getState();
    m.setViewport({ start: 0, end: 2 });
    expect(m.getState()).toBe(state);
    m.setViewport(null);
    expect(m.getWindow()).toMatchObject({ start: 0, end: 2 });
  });

  test('a sort change keeps the page when autoResetPage is off or the patch sets it', () => {
    const m = model({
      autoResetPage: false,
      initialState: { pagination: { pageIndex: 1, pageSize: 2 } },
    });
    m.toggleSort('name');
    expect(m.getState().pagination?.pageIndex).toBe(1);
    const n = model({ initialState: { pagination: { pageIndex: 1, pageSize: 2 } } });
    n.setState({
      sort: [{ id: 'age', direction: 'asc' }],
      pagination: { pageIndex: 2, pageSize: 2 },
    });
    expect(n.getState().pagination?.pageIndex).toBe(2);
  });

  test('removeFilter without a filter on the column does nothing', () => {
    const m = model();
    const listener = vi.fn();
    m.subscribe(listener);
    m.removeFilter('name');
    expect(listener).not.toHaveBeenCalled();
    m.setFilters([{ id: 'name', type: 'text', value: 'a' }]);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  test('setColumnVisible only changes state when visibility changes', () => {
    const m = model();
    const state = m.getState();
    m.setColumnVisible('name', true);
    expect(m.getState()).toBe(state);
    m.setColumnVisible('name', false);
    expect(m.getColumnLayout().all.map((c) => c.id)).not.toContain('name');
  });

  test('destroy drops listeners', () => {
    const m = model();
    const listener = vi.fn();
    m.subscribe(listener);
    m.destroy();
    m.toggleSort('name');
    expect(listener).not.toHaveBeenCalled();
    expect(m.getServerStatus()).toBeNull();
    m.retry();
  });
});

describe('GridModel selection', () => {
  test('the default row key follows row identity; primitives use their text', () => {
    const m = createGridModel<Person>({
      columns: personColumns,
      rows: people,
      selection: 'multiple',
    });
    const key = m.getRowKey(people[0]!);
    expect(m.getRowKey(people[0]!)).toBe(key);
    expect(m.getRowKey(people[1]!)).not.toBe(key);
    m.toggleRowSelected(key);
    m.setSort([{ id: 'name', direction: 'desc' }]);
    expect(ids(m.getSelectedRows())).toBe('a');
    const prim = createGridModel<string>({ columns: [{ id: 'x', header: 'X' }], rows: ['a'] });
    expect(prim.getRowKey('a')).toBe('a');
  });

  test('changing the selection mode trims or clears the selection', () => {
    const m = model();
    m.toggleRowSelected('e');
    m.toggleRowSelected('b');
    m.setSort([{ id: 'name', direction: 'asc' }]);
    m.setSelectionMode('multiple');
    expect(m.getSelectedCount()).toBe(2);
    m.setSelectionMode('single');
    expect(m.selectionMode).toBe('single');
    expect(ids(m.getSelectedRows())).toBe('b');
    m.setSelectionMode('multiple');
    expect(ids(m.getSelectedRows())).toBe('b');
    m.setSelectionMode('none');
    expect(m.getSelectedCount()).toBe(0);
    m.toggleRowSelected('a');
    expect(m.getSelectedCount()).toBe(0);
  });

  test('a single selection that is not in the result is dropped by setSelectionMode', () => {
    const m = model();
    m.toggleRowSelected('a');
    m.toggleRowSelected('b');
    m.setFilter({ id: 'name', type: 'text', value: 'zzz' });
    m.setSelectionMode('single');
    expect(m.getSelectedCount()).toBe(0);
  });

  test('the select-all state is cached until rows or selection change', () => {
    const m = model();
    m.selectAll();
    expect(m.getSelectAllState()).toBe('all');
    expect(m.getSelectAllState()).toBe('all');
    m.toggleRowSelected('a', false);
    expect(m.getSelectAllState()).toBe('some');
    m.selectAll();
    expect(m.getSelectAllState()).toBe('all');
  });
});

// ---------------------------------------------------------------- server mode

interface Call {
  req: ServerRowRequest;
  resolve: (value: { rows: Person[]; total: number }) => void;
  reject: (error: unknown) => void;
}

function fakeSource() {
  const calls: Call[] = [];
  const source: ServerDataSource<Person> = {
    getRows: (req) =>
      new Promise((resolve, reject) => {
        calls.push({ req, resolve, reject });
      }),
  };
  /** Answers call `i` with rows `start..end` of `data`. */
  const answer = async (i: number, data: readonly Person[] = people) => {
    const { req, resolve } = calls[i]!;
    resolve({ rows: data.slice(req.start, req.end), total: data.length });
    await Promise.resolve();
    await Promise.resolve();
  };
  return { calls, source, answer };
}

describe('GridModel server mode', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test('loads the first block after the debounce and reports the total', async () => {
    const { calls, source, answer } = fakeSource();
    const m = model({ rows: undefined, dataSource: source });
    expect(m.mode).toBe('server');
    expect(m.getServerStatus()).toMatchObject({ loading: true, totalKnown: false, total: 0 });
    expect(calls).toHaveLength(0);
    vi.advanceTimersByTime(100);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.req).toMatchObject({ start: 0, end: 100, sort: [], filters: [] });
    await answer(0);
    expect(m.getServerStatus()).toMatchObject({ loading: false, total: 7, totalKnown: true });
    expect(m.getTotalRowCount()).toBe(7);
    expect(ids(m.getPage().rows)).toBe('abcdefg');
    expect(m.getRow(2)?.id).toBe('c');
    expect(ids(m.getWindow().rows)).toBe('abcdefg');
  });

  test('a sort change drops the rows, aborts the request in flight and refetches', async () => {
    const { calls, source, answer } = fakeSource();
    const m = model({ rows: undefined, dataSource: source, debounce: 10 });
    vi.advanceTimersByTime(10);
    expect(calls).toHaveLength(1);
    m.toggleSort('name');
    expect(calls[0]!.req.signal.aborted).toBe(true);
    vi.advanceTimersByTime(10);
    expect(calls).toHaveLength(2);
    expect(calls[1]!.req.sort).toEqual([{ id: 'name', direction: 'asc' }]);
    // The superseded response is ignored even if the source answers it.
    await answer(0, people.slice(0, 1));
    expect(m.getServerStatus()?.totalKnown).toBe(false);
    await answer(1);
    expect(m.getTotalRowCount()).toBe(7);
  });

  test('the viewport requests its rows plus one viewport of overscan; loaded ranges send nothing', async () => {
    const { calls, source, answer } = fakeSource();
    const m = model({ rows: undefined, dataSource: source, debounce: 0 });
    vi.advanceTimersByTime(0);
    await answer(0);
    m.setViewport({ start: 2, end: 4 });
    vi.advanceTimersByTime(0);
    expect(calls).toHaveLength(1);
    expect(m.getWindow()).toMatchObject({ start: 2, end: 4 });
    const big = Array.from({ length: 1000 }, (_, i) => ({ ...people[0]!, id: `p${i}` }));
    m.setFilter({ id: 'name', type: 'text', value: 'x' });
    m.setViewport({ start: 500, end: 520 });
    vi.advanceTimersByTime(0);
    expect(calls.at(-1)!.req).toMatchObject({ start: 500, end: 540 });
    await answer(calls.length - 1, big);
    expect(m.getRow(510)?.id).toBe('p510');
    expect(m.getRow(560)).toBeUndefined();
  });

  test('pagination requests the page window', async () => {
    const { calls, source } = fakeSource();
    model({
      rows: undefined,
      dataSource: source,
      debounce: 0,
      initialState: { pagination: { pageIndex: 2, pageSize: 10 }, viewport: { start: 0, end: 5 } },
    });
    vi.advanceTimersByTime(0);
    expect(calls[0]!.req).toMatchObject({ start: 20, end: 25 });
    const other = fakeSource();
    model({
      rows: undefined,
      dataSource: other.source,
      debounce: 0,
      initialState: { pagination: { pageIndex: 1, pageSize: 10 } },
    });
    vi.advanceTimersByTime(0);
    expect(other.calls[0]!.req).toMatchObject({ start: 10, end: 20 });
  });

  test('errors are reported and retry sends the request again', async () => {
    const { calls, source, answer } = fakeSource();
    const m = model({ rows: undefined, dataSource: source, debounce: 0 });
    vi.advanceTimersByTime(0);
    calls[0]!.reject(new Error('down'));
    await Promise.resolve();
    await Promise.resolve();
    expect(m.getServerStatus()).toMatchObject({ loading: false });
    expect((m.getServerStatus()!.error as Error).message).toBe('down');
    m.retry();
    expect(calls).toHaveLength(2);
    await answer(1);
    expect(m.getServerStatus()).toMatchObject({ error: null, totalKnown: true });
  });

  test('abort errors and a throwing source are handled', async () => {
    const abort = Object.assign(new Error('aborted'), { name: 'AbortError' });
    const source: ServerDataSource<Person> = { getRows: () => Promise.reject(abort) };
    const m = model({ rows: undefined, dataSource: source, debounce: 0 });
    vi.advanceTimersByTime(0);
    await Promise.resolve();
    await Promise.resolve();
    expect(m.getServerStatus()!.error).toBeNull();
    const throwing: ServerDataSource<Person> = {
      getRows: () => {
        throw new Error('sync');
      },
    };
    const n = model({ rows: undefined, dataSource: throwing, debounce: 0 });
    vi.advanceTimersByTime(0);
    await Promise.resolve();
    await Promise.resolve();
    expect((n.getServerStatus()!.error as Error).message).toBe('sync');
  });

  test('select all stores { mode: all } and counts from the total', async () => {
    const { source, answer } = fakeSource();
    const m = model({ rows: undefined, dataSource: source, debounce: 0 });
    vi.advanceTimersByTime(0);
    await answer(0);
    expect(m.getSelectAllState()).toBe('none');
    m.toggleRowSelected('a');
    expect(m.getSelectAllState()).toBe('some');
    m.selectAll();
    expect(m.getState().selection).toEqual({ mode: 'all', except: new Set() });
    expect(m.getSelectAllState()).toBe('all');
    m.toggleRowSelected('b');
    expect(m.isSelected('b')).toBe(false);
    expect(m.getSelectedCount()).toBe(6);
    expect(m.getSelectAllState()).toBe('some');
    m.toggleRowSelected('b');
    expect(m.getSelectedCount()).toBe(7);
    m.setSelectionMode('single');
    expect(m.getSelectedCount()).toBe(0);
  });

  test('destroy aborts pending work and stops requests', async () => {
    const { calls, source } = fakeSource();
    const m = model({ rows: undefined, dataSource: source, debounce: 0 });
    vi.advanceTimersByTime(0);
    m.destroy();
    expect(calls[0]!.req.signal.aborted).toBe(true);
    m.setSort([{ id: 'name', direction: 'asc' }]);
    vi.advanceTimersByTime(100);
    expect(calls).toHaveLength(1);
  });

  test('a debounce that fires with the range already in flight only clears loading', async () => {
    const { calls, source, answer } = fakeSource();
    const m = model({ rows: undefined, dataSource: source, debounce: 0 });
    vi.advanceTimersByTime(0);
    m.setViewport({ start: 0, end: 10 });
    vi.advanceTimersByTime(0);
    expect(calls).toHaveLength(1);
    await answer(0);
    m.setViewport({ start: 1, end: 3 });
    vi.advanceTimersByTime(0);
    expect(calls).toHaveLength(1);
    expect(m.getServerStatus()!.loading).toBe(false);
  });
});
