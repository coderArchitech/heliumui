// Browser tests for ui-data-grid (TDD §19, §12, §21): virtualised rows and columns, pinned
// columns, cell renderers and the framework bridge, the viewport event and lifecycle.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { highlightPaint, withForcedHighlight } from 'test-utils/media';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import {
  UiDataGrid,
  dataGridKeyboard,
  type ColumnDef,
  type ServerDataSource,
  type ServerRowRequest,
} from './data-grid.js';

interface Person {
  id: string;
  name: string;
  age: number;
  team: string;
}

const people: Person[] = [
  { id: 'a', name: 'Ada', age: 36, team: 'core' },
  { id: 'b', name: 'Grace', age: 25, team: 'web' },
  { id: 'c', name: 'Alan', age: 41, team: 'data' },
];

const columns: ColumnDef<Person>[] = [
  { id: 'name', header: 'Name' },
  { id: 'age', header: 'Age', align: 'end', format: (v) => `${v as number} y` },
  { id: 'team', header: 'Team', field: 'team' },
];

const many = (count: number): Person[] =>
  Array.from({ length: count }, (_, i) => ({
    id: String(i),
    name: `Person ${i}`,
    age: i % 90,
    team: ['core', 'web', 'data'][i % 3]!,
  }));

async function grid<Row = Person>(props: Partial<UiDataGrid<Row>> = {}, height = '300px') {
  const el = await fixture<UiDataGrid<Row>>(
    html`<ui-data-grid label="People" style="--ui-data-grid-height: ${height}"></ui-data-grid>`,
  );
  Object.assign(el, { columns, rows: people }, props);
  await el.updateComplete;
  return el;
}

const root = (el: HTMLElement) => el.shadowRoot!;
const dataRows = (el: HTMLElement) => [
  ...root(el).querySelectorAll<HTMLElement>('.rows [role="row"]'),
];
const rowText = (row: HTMLElement) =>
  [...row.querySelectorAll('[role="gridcell"]')].map((c) => c.textContent!.trim());
/** Waits for the next frame (the virtualiser and scroll handler are frame-batched). */
const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

afterEach(() => vi.restoreAllMocks());

describe('ui-data-grid rendering', () => {
  test('defines the tag with the documented defaults', async () => {
    const el = await fixture<UiDataGrid>(html`<ui-data-grid label="Empty"></ui-data-grid>`);
    expect(customElements.get('ui-data-grid')).toBe(UiDataGrid);
    expect(el.columns).toEqual([]);
    expect(el.rows).toEqual([]);
    expect(el.rowKey).toBeUndefined();
    expect(root(el).querySelector('[part="label"]')!.hasAttribute('hidden')).toBe(true);
  });

  test('renders a grid named by label, with column headers and cells', async () => {
    const el = await grid();
    await expect.element(page.getByRole('grid', { name: 'People' })).toBeVisible();
    await expect.element(page.getByRole('columnheader', { name: 'Team' })).toBeVisible();
    await expect.element(page.getByRole('gridcell', { name: 'Grace' })).toBeVisible();
    expect(dataRows(el).map(rowText)).toEqual([
      ['Ada', '36 y', 'core'],
      ['Grace', '25 y', 'web'],
      ['Alan', '41 y', 'data'],
    ]);
    expect(root(el).querySelector('[role="gridcell"][data-align="end"]')).not.toBeNull();
  });

  test('the label slot is a visible label that names the grid', async () => {
    const el = await fixture<UiDataGrid>(
      html`<ui-data-grid><span slot="label">Team</span></ui-data-grid>`,
    );
    expect(root(el).querySelector('[part="label"]')!.hasAttribute('hidden')).toBe(false);
    await expect.element(page.getByRole('grid', { name: 'Team' })).toBeVisible();
  });

  test('warns in development without a label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await fixture(html`<ui-data-grid></ui-data-grid>`);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-data-grid> needs a label'));
  });

  test('aria-rowcount and aria-colcount give the full totals; rows and cells their index', async () => {
    const el = await grid({ rows: many(10_000) });
    const body = root(el).querySelector('[role="grid"]')!;
    expect(body.getAttribute('aria-rowcount')).toBe('10001');
    expect(body.getAttribute('aria-colcount')).toBe('3');
    const first = dataRows(el)[0]!;
    expect(first.getAttribute('aria-rowindex')).toBe('2');
    expect(first.querySelectorAll('[role="gridcell"]')[2]!.getAttribute('aria-colindex')).toBe('3');
  });

  test('a cell template and null values', async () => {
    const el = await grid({
      columns: [
        { id: 'name', header: 'Name', cell: (p: Person) => html`<strong>${p.name}</strong>` },
        { id: 'missing', header: 'Missing' },
      ],
    });
    expect(root(el).querySelector('[role="gridcell"] strong')!.textContent).toBe('Ada');
    expect(rowText(dataRows(el)[0]!)).toEqual(['Ada', '']);
  });
});

describe('ui-data-grid virtualisation', () => {
  test('renders only the rows in view plus overscan, recycled while scrolling', async () => {
    const el = await grid({ rows: many(100_000) });
    await frame();
    await frame();
    await el.updateComplete;
    const rendered = dataRows(el);
    expect(rendered.length).toBeGreaterThan(5);
    expect(rendered.length).toBeLessThan(30);
    const firstNode = rendered[0];
    el.scrollToIndex(50_000, 'start');
    await frame();
    await el.updateComplete;
    const after = dataRows(el);
    expect(after.some((row) => rowText(row)[0] === 'Person 50000')).toBe(true);
    // The same nodes show other rows (recycling by position, not keys).
    expect(after[0]).toBe(firstNode);
    expect(after[0]!.getAttribute('aria-rowindex')).not.toBe('2');
  });

  test('fires ui-viewport-change when scrolling changes the rows in view', async () => {
    const el = await grid({ rows: many(1000) });
    const spy = vi.fn();
    el.addEventListener('ui-viewport-change', spy);
    await frame();
    expect(spy).not.toHaveBeenCalled();
    el.scrollToIndex(500, 'start');
    await frame();
    await frame();
    expect(spy).toHaveBeenCalled();
    const detail = spy.mock.lastCall![0].detail as { first: number; last: number };
    expect(detail.first).toBeGreaterThanOrEqual(499);
    expect(detail.first).toBeLessThanOrEqual(500);
    expect(detail.last).toBeGreaterThan(detail.first);
  });

  test('virtualises columns above 30 and keeps pinned columns rendered', async () => {
    const wide: ColumnDef<Record<string, string>>[] = Array.from({ length: 60 }, (_, c) => ({
      id: `c${c}`,
      header: `Column ${c}`,
      width: 100,
      pinned: c === 0 ? ('start' as const) : c === 59 ? ('end' as const) : undefined,
    }));
    const rows = Array.from({ length: 50 }, (_, r) =>
      Object.fromEntries(wide.map((c) => [c.id, `${r}:${c.id}`])),
    );
    const el = await grid<Record<string, string>>({ columns: wide, rows }, '300px');
    el.style.inlineSize = '600px';
    await frame();
    await frame();
    await el.updateComplete;
    const headers = () =>
      [...root(el).querySelectorAll('[role="columnheader"]')].map((h) => h.textContent!.trim());
    expect(headers().length).toBeLessThan(20);
    expect(headers()[0]).toBe('Column 0');
    expect(headers().at(-1)).toBe('Column 59');
    expect(root(el).querySelector('[role="grid"]')!.getAttribute('aria-colcount')).toBe('60');
    const body = root(el).querySelector<HTMLElement>('[part="body"]')!;
    body.scrollLeft = 3000;
    await frame();
    await frame();
    await el.updateComplete;
    expect(headers()).toContain('Column 31');
    expect(headers()).not.toContain('Column 2');
    expect(headers()[0]).toBe('Column 0');
    // Pinned cells stick to their edges.
    const pinned = root(el).querySelector<HTMLElement>('[role="columnheader"][data-ps="0"]')!;
    expect(getComputedStyle(pinned).position).toBe('sticky');
    const gridBox = body.getBoundingClientRect();
    expect(Math.abs(pinned.getBoundingClientRect().left - gridBox.left)).toBeLessThan(3);
    const end = root(el).querySelector<HTMLElement>('[role="columnheader"][data-pe="0"]')!;
    expect(
      Math.abs(
        end.getBoundingClientRect().right - body.getBoundingClientRect().left - body.clientWidth,
      ),
    ).toBeLessThan(3);
  });

  test('pinned start columns stick to the right edge in RTL', async () => {
    document.documentElement.dir = 'rtl';
    try {
      const pinnedColumns = columns.map((c, i) =>
        i === 0 ? { ...c, pinned: 'start' as const } : { ...c, width: 400 },
      );
      const el = await grid({ columns: pinnedColumns });
      const body = root(el).querySelector<HTMLElement>('[part="body"]')!;
      body.scrollLeft = -300;
      await frame();
      const pinned = root(el).querySelector<HTMLElement>('[role="columnheader"][data-ps="0"]')!;
      const box = body.getBoundingClientRect();
      expect(
        Math.abs(
          pinned.getBoundingClientRect().right - (box.left + body.clientLeft + body.clientWidth),
        ),
      ).toBeLessThan(3);
    } finally {
      document.documentElement.removeAttribute('dir');
    }
  });

  test('the focused row stays rendered when it scrolls out of the window', async () => {
    const el = await grid({ rows: many(10_000) });
    await frame();
    const cell = root(el).querySelector<HTMLElement>('.rows [role="gridcell"]')!;
    cell.focus();
    await el.updateComplete;
    el.scrollToIndex(5000, 'start');
    await frame();
    await el.updateComplete;
    const kept = root(el).querySelector('.rows [aria-rowindex="2"]');
    expect(kept).not.toBeNull();
    expect(dataRows(el).some((row) => row.getAttribute('aria-rowindex') === '5002')).toBe(true);
    expect(root(el).activeElement).toBe(kept!.querySelector('[role="gridcell"]'));
  });
});

describe('ui-data-grid framework bridge', () => {
  test('renderCell mounts per recycled cell and cleans up when the row changes or the grid goes', async () => {
    const cleanups: string[] = [];
    const renderCell = vi.fn((cell: HTMLElement, row: Person) => {
      cell.textContent = `mounted ${row.name}`;
      return () => cleanups.push(row.name);
    });
    const el = await grid({ columns: [{ id: 'name', header: 'Name', renderCell }] });
    expect(rowText(dataRows(el)[1]!)).toEqual(['mounted Grace']);
    expect(renderCell).toHaveBeenCalledTimes(3);
    el.requestUpdate();
    await el.updateComplete;
    expect(renderCell).toHaveBeenCalledTimes(3);
    el.rows = [people[2]!];
    await el.updateComplete;
    expect(rowText(dataRows(el)[0]!)).toEqual(['mounted Alan']);
    expect(cleanups).toEqual(['Ada', 'Grace', 'Alan']);
    el.remove();
    expect(cleanups).toEqual(['Ada', 'Grace', 'Alan', 'Alan']);
  });
});

describe('ui-data-grid lifecycle', () => {
  test('removes its scroll listener on disconnect', async () => {
    const el = await grid();
    const body = root(el).querySelector<HTMLElement>('[part="body"]')!;
    const remove = vi.spyOn(body, 'removeEventListener');
    el.remove();
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
  });

  test('uses the default row key: the id property, else the row object', async () => {
    const el = await grid<{ name: string }>({
      columns: [{ id: 'name', header: 'Name' }],
      rows: [{ name: 'no id' }],
    });
    expect(rowText(dataRows(el)[0]!)).toEqual(['no id']);
  });
});

/** The focused element inside the grid's shadow root. */
const active = (el: HTMLElement) => el.shadowRoot!.activeElement as HTMLElement | null;
/** Grid row (`data-r`) and column (`data-c`) of the focused cell. */
const at = (el: HTMLElement) => {
  const cell = active(el)!.closest<HTMLElement>('[data-c]')!;
  return [Number(cell.parentElement!.dataset.r), Number(cell.dataset.c)];
};
/** Waits for the lazily loaded filter row. */
const filterRow = async (el: HTMLElement & { updateComplete: Promise<unknown> }) => {
  await expect.poll(() => el.shadowRoot!.querySelector('.filters')).not.toBeNull();
  await el.updateComplete;
};
/** Focuses the grid's tab stop (the first header cell's control) the way Tab would. */
const focusFirst = async (el: HTMLElement & { updateComplete: Promise<unknown> }) => {
  el.shadowRoot!.querySelector<HTMLElement>('[tabindex="0"]')!.focus();
  await el.updateComplete;
};

describe('ui-data-grid keyboard', () => {
  test('one cell is tabbable: the first header cell to start with', async () => {
    const el = await grid();
    const tabbable = [...root(el).querySelectorAll('[tabindex="0"]')];
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]!.textContent!.trim()).toBe('Name');
    await userEvent.tab();
    expect(active(el)!.textContent!.trim()).toBe('Name');
  });

  test('every key in the map does what it says', async () => {
    const filtered = columns.map((c) => (c.id === 'team' ? { ...c, filter: 'text' as const } : c));
    const el = await grid({
      rows: many(200),
      selection: 'multiple',
      columns: filtered,
      resizable: true,
      reorderable: true,
    });
    await filterRow(el);
    await frame();
    await testKeyboardMap(el, dataGridKeyboard, {
      events: ['ui-row-activate'],
      setup: async ({ key }) => {
        // Start in the middle so every move has room; F2 and Escape start in the filter row.
        const start =
          key === 'Enter'
            ? [2, 2]
            : key === 'F2' || key === 'Escape'
              ? [1, 3]
              : key.startsWith('Alt+')
                ? [0, 2]
                : [4, 2];
        el.selected = [];
        el.columnWidths = {};
        el.columnOrder = [];
        el.scrollToIndex(0, 'start');
        await frame();
        await frame();
        await el.updateComplete;
        const cell = root(el).querySelector<HTMLElement>(
          `[data-r="${start[0]}"] > [data-c="${start[1]}"]`,
        )!;
        (cell.querySelector<HTMLElement>('button') ?? cell).focus();
        if (key === 'Escape') cell.querySelector<HTMLElement>('.f')!.focus();
        await el.updateComplete;
      },
      expect: {
        ArrowRight: () => expect(at(el)).toEqual([4, 3]),
        ArrowLeft: () => expect(at(el)).toEqual([4, 1]),
        ArrowDown: () => expect(at(el)).toEqual([5, 2]),
        ArrowUp: () => expect(at(el)).toEqual([3, 2]),
        Home: () => expect(at(el)).toEqual([4, 0]),
        End: () => expect(at(el)).toEqual([4, 3]),
        'Control+Home': () => expect(at(el)).toEqual([0, 0]),
        'Control+End': () => expect(at(el)).toEqual([201, 3]),
        PageDown: () => expect(at(el)[0]).toBeGreaterThan(6),
        PageUp: () => expect(at(el)).toEqual([2, 2]),
        Enter: ({ effects }) => expect(effects.events).toContain('ui-row-activate'),
        F2: () => expect(active(el)!.matches('input.f[tabindex="0"]')).toBe(true),
        Escape: () => expect(active(el)!.matches('[data-c="3"].filter')).toBe(true),
        ' ': () => expect(el.selected).toHaveLength(1),
        'Control+a': () => expect(el.selected).toHaveLength(200),
        'Alt+ArrowRight': () => expect(el.columnWidths).toEqual({ age: 166 }),
        'Alt+ArrowLeft': () => expect(el.columnWidths).toEqual({ age: 134 }),
        'Alt+Shift+ArrowRight': () => expect(el.columnOrder).toEqual(['name', 'team', 'age']),
        'Alt+Shift+ArrowLeft': () => expect(el.columnOrder).toEqual(['age', 'name', 'team']),
        'Alt+ArrowDown': () =>
          expect.poll(() => root(el).querySelector('.menu')!.matches(':popover-open')).toBe(true),
      },
    });
  });

  test('moves stop at the edges and the header row is part of the grid', async () => {
    const el = await grid();
    await focusFirst(el);
    await userEvent.keyboard('{ArrowUp}{ArrowLeft}');
    expect(at(el)).toEqual([0, 0]);
    await userEvent.keyboard('{ArrowDown}');
    expect(at(el)).toEqual([1, 0]);
    expect(active(el)!.textContent!.trim()).toBe('Ada');
    await userEvent.keyboard('{End}{ArrowRight}{Control>}{End}{/Control}{ArrowDown}');
    expect(at(el)).toEqual([3, 2]);
    expect([...root(el).querySelectorAll('[tabindex="0"]')]).toHaveLength(1);
  });

  test('ArrowRight moves to the previous column in RTL', async () => {
    const el = await grid();
    el.setAttribute('dir', 'rtl');
    await focusFirst(el);
    await userEvent.keyboard('{ArrowLeft}');
    expect(at(el)).toEqual([0, 1]);
    await userEvent.keyboard('{ArrowRight}');
    expect(at(el)).toEqual([0, 0]);
  });

  test('moving down past the rows in view scrolls the row into view under the header', async () => {
    const el = await grid({ rows: many(1000) });
    await frame();
    await focusFirst(el);
    for (let i = 0; i < 15; i++) await userEvent.keyboard('{ArrowDown}');
    expect(at(el)).toEqual([15, 0]);
    const body = root(el).querySelector<HTMLElement>('[part="body"]')!;
    const head = root(el).querySelector<HTMLElement>('.head')!.getBoundingClientRect();
    const cell = active(el)!.getBoundingClientRect();
    const box = body.getBoundingClientRect();
    expect(cell.top).toBeGreaterThanOrEqual(head.bottom - 1);
    expect(cell.bottom).toBeLessThanOrEqual(box.bottom + 1);
    await userEvent.keyboard('{Control>}{End}{/Control}');
    expect(at(el)).toEqual([1000, 2]);
    await frame();
    await el.updateComplete;
    expect(active(el)!.textContent!.trim()).toBe('core');
    await userEvent.keyboard('{Control>}{Home}{/Control}{ArrowDown}');
    expect(active(el)!.textContent!.trim()).toBe('Person 0');
  });

  test('moving to a scrolled-out column scrolls it into view (column virtualisation)', async () => {
    const wide: ColumnDef<Record<string, string>>[] = Array.from({ length: 40 }, (_, c) => ({
      id: `c${c}`,
      header: `Column ${c}`,
      width: 100,
    }));
    const el = await grid<Record<string, string>>({ columns: wide, rows: [{ c0: 'x' }] });
    el.style.inlineSize = '500px';
    await frame();
    await frame();
    await el.updateComplete;
    await focusFirst(el);
    await userEvent.keyboard('{End}');
    expect(active(el)!.textContent!.trim()).toBe('Column 39');
    await userEvent.keyboard('{Home}');
    expect(active(el)!.textContent!.trim()).toBe('Column 0');
  });

  test('Enter on a data cell and a double click fire ui-row-activate', async () => {
    const el = await grid();
    const spy = vi.fn();
    document.addEventListener('ui-row-activate', spy);
    try {
      await focusFirst(el);
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy.mock.lastCall![0].detail).toEqual({ row: people[1], key: 'b', index: 1 });
      await userEvent.dblClick(page.getByRole('gridcell', { name: 'Alan' }));
      expect(spy.mock.lastCall![0].detail.key).toBe('c');
      await userEvent.keyboard('{Control>}{Home}{/Control}{Enter}');
      expect(spy).toHaveBeenCalledTimes(2);
    } finally {
      document.removeEventListener('ui-row-activate', spy);
    }
  });
});

const names = (el: HTMLElement) => dataRows(el).map((row) => rowText(row)[0]);
/** Data rows in visual order (the DOM holds them in slot order). */
const ordered = (el: HTMLElement) =>
  dataRows(el)
    .sort((a, b) => Number(a.dataset.r) - Number(b.dataset.r))
    .map((row) => rowText(row).filter((t) => t !== '')[0]);
const header = (name: string) => page.getByRole('button', { name });
const announced = async () => {
  await frame();
  return document.querySelector('[data-ui-announcer="polite"]')?.textContent;
};

describe('ui-data-grid sorting', () => {
  test('a header click cycles ascending, descending and unsorted, with aria-sort', async () => {
    const el = await grid();
    const spy = vi.fn();
    el.addEventListener('ui-sort-change', spy);
    await userEvent.click(header('Name'));
    expect(el.sort).toEqual([{ id: 'name', direction: 'asc' }]);
    expect(ordered(el)).toEqual(['Ada', 'Alan', 'Grace']);
    const th = root(el).querySelector('[role="columnheader"]')!;
    expect(th.getAttribute('aria-sort')).toBe('ascending');
    expect(await announced()).toBe('Sorted by Name, ascending');
    await userEvent.click(header('Name'));
    expect(ordered(el)).toEqual(['Grace', 'Alan', 'Ada']);
    expect(th.getAttribute('aria-sort')).toBe('descending');
    expect(await announced()).toBe('Sorted by Name, descending');
    await userEvent.click(header('Name'));
    expect(el.sort).toEqual([]);
    expect(th.hasAttribute('aria-sort')).toBe(false);
    expect(await announced()).toBe('Not sorted');
    expect(spy).toHaveBeenCalledTimes(3);
    expect(spy.mock.calls[0]![0].detail).toEqual({
      sort: [{ id: 'name', direction: 'asc' }],
      column: 'name',
      direction: 'asc',
    });
    expect(spy.mock.calls[2]![0].detail.direction).toBeNull();
  });

  test('Shift+click adds a column; only the primary column has aria-sort', async () => {
    const el = await grid({ rows: [...people, { id: 'd', name: 'Bea', age: 25, team: 'web' }] });
    await userEvent.click(header('Age'));
    await userEvent.keyboard('{Shift>}');
    await userEvent.click(header('Name'));
    await userEvent.keyboard('{/Shift}');
    expect(el.sort).toEqual([
      { id: 'age', direction: 'asc' },
      { id: 'name', direction: 'asc' },
    ]);
    expect(ordered(el)).toEqual(['Bea', 'Grace', 'Ada', 'Alan']);
    expect(root(el).querySelectorAll('[aria-sort]')).toHaveLength(1);
    expect([...root(el).querySelectorAll('.order')].map((o) => o.textContent)).toEqual(['2', '1']);
  });

  test('Enter on a header sorts; unsortable columns have no button', async () => {
    const el = await grid({
      columns: columns.map((c) => (c.id === 'team' ? { ...c, sortable: false } : c)),
    });
    await focusFirst(el);
    await userEvent.keyboard('{Enter}');
    expect(el.sort).toEqual([{ id: 'name', direction: 'asc' }]);
    expect(root(el).querySelectorAll('.sort')).toHaveLength(2);
    await userEvent.keyboard('{End}');
    expect(active(el)!.getAttribute('role')).toBe('columnheader');
  });

  test('preventDefault keeps the order; setting sort from code fires nothing', async () => {
    const el = await grid();
    const spy = vi.fn((e: Event) => e.preventDefault());
    el.addEventListener('ui-sort-change', spy);
    await userEvent.click(header('Age'));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(el.sort).toEqual([]);
    expect(names(el)).toEqual(['Ada', 'Grace', 'Alan']);
    el.sort = [{ id: 'age', direction: 'desc' }];
    await el.updateComplete;
    expect(ordered(el)).toEqual(['Alan', 'Ada', 'Grace']);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  test('sorts 100,000 rows', async () => {
    const el = await grid({ rows: many(100_000) });
    el.sort = [{ id: 'age', direction: 'desc' }];
    await el.updateComplete;
    expect(rowText(dataRows(el).find((r) => r.dataset.r === '1')!)[1]).toBe('89 y');
  });
});

describe('ui-data-grid selection', () => {
  test('multiple: row checkboxes, select all and aria-selected', async () => {
    const el = await grid({ selection: 'multiple' });
    const spy = vi.fn();
    el.addEventListener('ui-selection-change', spy);
    expect(root(el).querySelector('[role="grid"]')!.getAttribute('aria-multiselectable')).toBe(
      'true',
    );
    await userEvent.click(page.getByRole('checkbox', { name: 'Select Grace' }));
    expect(el.selected).toEqual(['b']);
    expect(spy.mock.lastCall![0].detail).toEqual({ selected: ['b'] });
    expect(await announced()).toBe('1 item selected');
    const row = root(el).querySelector('[data-r="2"]')!;
    expect(row.getAttribute('aria-selected')).toBe('true');
    expect(row.hasAttribute('data-selected')).toBe(true);
    const all = root(el).querySelector<HTMLInputElement>('[role="columnheader"] input')!;
    expect(all.indeterminate).toBe(true);
    await userEvent.click(page.getByRole('checkbox', { name: 'Select all rows' }));
    expect(el.selected.sort()).toEqual(['a', 'b', 'c']);
    expect(all.checked).toBe(true);
    expect(await announced()).toBe('3 items selected');
    await userEvent.click(page.getByRole('checkbox', { name: 'Select all rows' }));
    expect(el.selected).toEqual([]);
  });

  test('single: radio buttons replace the selection; Space toggles the focused row', async () => {
    const el = await grid({ selection: 'single' });
    await userEvent.click(page.getByRole('radio', { name: 'Select Ada' }));
    await userEvent.click(page.getByRole('radio', { name: 'Select Alan' }));
    expect(el.selected).toEqual(['c']);
    // Focus a text cell in Grace's row and press Space.
    root(el).querySelector<HTMLElement>('[data-r="2"] > [data-c="1"]')!.focus();
    await userEvent.keyboard(' ');
    expect(el.selected).toEqual(['b']);
    await userEvent.keyboard(' ');
    expect(el.selected).toEqual([]);
    expect(root(el).querySelector('[role="columnheader"].sel')!.textContent!.trim()).toBe(
      'Select all rows',
    );
  });

  test('Ctrl+A selects every row in multiple mode', async () => {
    const el = await grid({ selection: 'multiple' });
    root(el).querySelector<HTMLElement>('[data-r="1"] > [data-c="1"]')!.focus();
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(el.selected).toHaveLength(3);
  });

  test('preventDefault keeps the selection and puts the control back', async () => {
    const el = await grid({ selection: 'multiple', selected: ['a'] });
    el.addEventListener('ui-selection-change', (e) => e.preventDefault());
    const box = page.getByRole('checkbox', { name: 'Select Ada' });
    await userEvent.click(box);
    expect(el.selected).toEqual(['a']);
    await expect.element(box).toBeChecked();
    await userEvent.click(page.getByRole('checkbox', { name: 'Select all rows' }));
    await expect.element(page.getByRole('checkbox', { name: 'Select all rows' })).not.toBeChecked();
  });

  test('setting selected or selection from code fires nothing; single keeps one key', async () => {
    const el = await grid({ selection: 'multiple' });
    const spy = vi.fn();
    el.addEventListener('ui-selection-change', spy);
    el.selected = ['a', 'c'];
    await el.updateComplete;
    expect(root(el).querySelectorAll('[aria-selected="true"]')).toHaveLength(2);
    el.selection = 'single';
    await el.updateComplete;
    expect(root(el).querySelectorAll('[aria-selected="true"]')).toHaveLength(1);
    el.selection = 'none';
    await el.updateComplete;
    expect(root(el).querySelector('.sel')).toBeNull();
    expect(root(el).querySelector('[aria-selected]')).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });

  test('a custom rowKey', async () => {
    const el = await grid({ selection: 'multiple', rowKey: (p: Person) => `k-${p.name}` });
    await userEvent.click(page.getByRole('checkbox', { name: 'Select Alan' }));
    expect(el.selected).toEqual(['k-Alan']);
  });
});

const filterColumns: ColumnDef<Person>[] = [
  { id: 'name', header: 'Name', filter: 'text' },
  { id: 'age', header: 'Age', filter: 'number' },
  { id: 'team', header: 'Team', filter: 'set' },
];

describe('ui-data-grid filtering', () => {
  test('without a `filter` column there is no filter row', async () => {
    const el = await grid();
    await frame();
    expect(root(el).querySelector('.filters')).toBeNull();
    expect(root(el).querySelector('[role="grid"]')).toHaveAttribute('aria-rowcount', '4');
  });

  test('a filter row below the header, counted in aria-rowcount', async () => {
    const el = await grid({ columns: filterColumns });
    await filterRow(el);
    const row = root(el).querySelector('.filters')!;
    expect(row).toHaveAttribute('aria-rowindex', '2');
    expect(root(el).querySelector('[role="grid"]')).toHaveAttribute('aria-rowcount', '5');
    expect(dataRows(el)[0]).toHaveAttribute('aria-rowindex', '3');
    await expect.element(page.getByRole('searchbox', { name: 'Filter Name' })).toBeInTheDocument();
    await expect
      .element(page.getByRole('spinbutton', { name: 'Filter Age (From)' }))
      .toBeInTheDocument();
    await expect.element(page.getByRole('combobox', { name: 'Filter Team' })).toBeInTheDocument();
    // Controls are not tab stops until their cell is edited.
    expect(row.querySelectorAll('[tabindex="0"]')).toHaveLength(0);
  });

  test('a filter control keeps focus once its cell starts editing', async () => {
    const el = await grid({ columns: filterColumns });
    await filterRow(el);
    const input = root(el).querySelector<HTMLInputElement>('input.f[type="search"]')!;
    // Focus first, as a click or a typing user does; the edit-mode update must not move it.
    input.focus();
    await el.updateComplete;
    await frame();
    expect(root(el).activeElement).toBe(input);
  });

  test('typing in a text filter fires ui-filter-change and filters the rows, then announces the count', async () => {
    const el = await grid({ columns: filterColumns });
    await filterRow(el);
    const spy = vi.fn();
    el.addEventListener('ui-filter-change', spy);
    await userEvent.fill(page.getByRole('searchbox', { name: 'Filter Name' }), 'al');
    expect(spy).toHaveBeenCalled();
    const { detail } = spy.mock.lastCall![0] as CustomEvent;
    expect(detail).toEqual({
      filters: [{ id: 'name', type: 'text', value: 'al' }],
      column: 'name',
    });
    expect(el.filters).toEqual([{ id: 'name', type: 'text', value: 'al' }]);
    await el.updateComplete;
    expect(names(el)).toEqual(['Alan']);
    await expect
      .poll(() => document.querySelector('[data-ui-announcer="polite"]')?.textContent, {
        timeout: 2000,
      })
      .toContain('1 row');
  });

  test('number bounds and the set filter combine (AND)', async () => {
    const el = await grid({ columns: filterColumns });
    await filterRow(el);
    await userEvent.fill(page.getByRole('spinbutton', { name: 'Filter Age (From)' }), '30');
    await el.updateComplete;
    expect(names(el).sort()).toEqual(['Ada', 'Alan']);
    await userEvent.selectOptions(page.getByRole('combobox', { name: 'Filter Team' }), 'data');
    await el.updateComplete;
    expect(names(el)).toEqual(['Alan']);
    expect(el.filters).toEqual([
      { id: 'age', type: 'number', min: 30, max: undefined },
      { id: 'team', type: 'set', values: ['data'] },
    ]);
    await userEvent.selectOptions(page.getByRole('combobox', { name: 'Filter Team' }), 'All');
    expect(el.filters).toEqual([{ id: 'age', type: 'number', min: 30, max: undefined }]);
  });

  test('a date filter keeps rows between the bounds', async () => {
    const rows = [
      { id: '1', name: 'Old', on: '2020-05-01' },
      { id: '2', name: 'New', on: '2024-05-01' },
    ];
    const el = await grid<(typeof rows)[number]>({
      rows,
      columns: [
        { id: 'name', header: 'Name' },
        { id: 'on', header: 'On', filter: 'date' },
      ],
    });
    await filterRow(el);
    await userEvent.fill(page.getByRole('textbox', { name: 'Filter On (From)' }), '2023-01-01');
    await el.updateComplete;
    expect(names(el)).toEqual(['New']);
    expect(el.filters).toEqual([{ id: 'on', type: 'date', from: '2023-01-01', to: undefined }]);
  });

  test('cancelling ui-filter-change keeps the filters and puts the control back', async () => {
    const el = await grid({ columns: filterColumns });
    await filterRow(el);
    el.addEventListener('ui-filter-change', (e) => e.preventDefault());
    const input = page.getByRole('searchbox', { name: 'Filter Name' });
    await userEvent.fill(input, 'x');
    await el.updateComplete;
    expect(el.filters).toEqual([]);
    expect(dataRows(el)).toHaveLength(3);
    await expect.element(input).toHaveValue('');
  });

  test('setting filters from code filters and shows them, without an event', async () => {
    const el = await grid({ columns: filterColumns });
    await filterRow(el);
    const spy = vi.fn();
    el.addEventListener('ui-filter-change', spy);
    el.filters = [
      { id: 'name', type: 'text', value: 'gr' },
      { id: 'team', type: 'set', values: ['web'] },
    ];
    await el.updateComplete;
    expect(names(el)).toEqual(['Grace']);
    await expect.element(page.getByRole('searchbox', { name: 'Filter Name' })).toHaveValue('gr');
    await expect
      .element(page.getByRole('combobox', { name: 'Filter Team' }))
      .toHaveDisplayValue('web');
    expect(spy).not.toHaveBeenCalled();
  });

  test('Enter edits a filter cell, Escape returns to it, leaving ends editing', async () => {
    const el = await grid({ columns: filterColumns });
    await filterRow(el);
    root(el).querySelector<HTMLElement>('[tabindex="0"]')!.focus();
    await userEvent.keyboard('{ArrowDown}');
    await el.updateComplete;
    expect(at(el)).toEqual([1, 0]);
    await userEvent.keyboard('{ArrowRight}{Enter}');
    await el.updateComplete;
    expect(active(el)).toHaveAttribute('data-b', 'low');
    // While editing, Tab moves between the cell's controls and arrow keys stay in them.
    await userEvent.tab();
    expect(active(el)).toHaveAttribute('data-b', 'high');
    await userEvent.keyboard('{ArrowLeft}{Escape}');
    await el.updateComplete;
    expect(at(el)).toEqual([1, 1]);
    expect(active(el)!.classList.contains('filter')).toBe(true);
    expect(root(el).querySelectorAll('.f[tabindex="0"]')).toHaveLength(0);
    await userEvent.keyboard('{ArrowDown}');
    expect(at(el)).toEqual([2, 1]);
  });

  test('removing every column `filter` removes the filter row', async () => {
    const el = await grid({ columns: filterColumns });
    await filterRow(el);
    // Columns change to have no filter: the filter row goes away.
    el.columns = columns;
    await el.updateComplete;
    expect(root(el).querySelector('.filters')).toBeNull();
  });
});

/** Waits until the lazily loaded feature has rendered `selector`. */
const loaded = async (el: UiDataGrid<Person>, selector: string) => {
  await expect.poll(() => el.shadowRoot!.querySelector(selector)).not.toBeNull();
  await el.updateComplete;
};
const headerCell = (el: HTMLElement, name: string) =>
  [...root(el).querySelectorAll<HTMLElement>('[role="columnheader"]')].find(
    (h) => h.textContent!.trim() === name,
  )!;
const width = (el: HTMLElement, name: string) => headerCell(el, name).getBoundingClientRect().width;

describe('ui-data-grid column resize', () => {
  test('without resizable there is no resize handle', async () => {
    const el = await grid();
    await frame();
    expect(root(el).querySelector('.rz')).toBeNull();
    expect(el.resizable).toBe(false);
  });

  test('resizable adds a hidden resize handle to every data header', async () => {
    const el = await grid({ resizable: true, selection: 'multiple' });
    await loaded(el, '.rz');
    expect(el).toHaveAttribute('resizable');
    const handles = root(el).querySelectorAll('.rz');
    expect(handles).toHaveLength(3);
    for (const handle of handles) expect(handle).toHaveAttribute('aria-hidden', 'true');
  });

  test('dragging a header edge resizes the column and fires ui-column-resize once', async () => {
    const el = await grid({ resizable: true });
    await loaded(el, '.rz');
    const spy = vi.fn();
    el.addEventListener('ui-column-resize', spy);
    const handle = headerCell(el, 'Name').querySelector<HTMLElement>('.rz')!;
    // From the handle to 60 px past it, inside the next column.
    await userEvent.dragAndDrop(handle, headerCell(el, 'Age'), {
      sourcePosition: { x: 4, y: 10 },
      targetPosition: { x: 64, y: 10 },
    } as never);
    await el.updateComplete;
    expect(spy).toHaveBeenCalledTimes(1);
    const { detail } = spy.mock.lastCall![0] as CustomEvent;
    expect(detail.column).toBe('name');
    // The pointer starts 4 px into the 8 px handle at the column's end: 150 - 4 + 4 + 64.
    expect(detail.width).toBeGreaterThanOrEqual(214);
    expect(detail.width).toBeLessThanOrEqual(222);
    expect(el.columnWidths).toEqual({ name: detail.width });
    expect(width(el, 'Name')).toBe(detail.width);
  });

  test('Alt+ArrowRight and Alt+ArrowLeft resize the focused header, within minWidth and maxWidth', async () => {
    const el = await grid({
      resizable: true,
      columns: [{ id: 'name', header: 'Name', width: 100, minWidth: 80, maxWidth: 130 }],
    });
    await loaded(el, '.rz');
    await focusFirst(el);
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await el.updateComplete;
    expect(el.columnWidths).toEqual({ name: 116 });
    expect(width(el, 'Name')).toBe(116);
    await userEvent.keyboard('{Alt>}{ArrowRight}{ArrowRight}{/Alt}');
    expect(el.columnWidths).toEqual({ name: 130 });
    await userEvent.keyboard('{Alt>}{ArrowLeft}{ArrowLeft}{ArrowLeft}{/Alt}');
    expect(el.columnWidths).toEqual({ name: 82 });
    await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    expect(el.columnWidths).toEqual({ name: 80 });
    // Focus stays on the header, and the width is announced.
    expect(at(el)).toEqual([0, 0]);
    await expect
      .poll(() => document.querySelector('[data-ui-announcer="polite"]')?.textContent)
      .toContain('Name, 80 pixels');
  });

  test('Alt+ArrowLeft widens in RTL', async () => {
    const el = await fixture<UiDataGrid<Person>>(
      html`<div dir="rtl"><ui-data-grid label="People" resizable></ui-data-grid></div>`,
    ).then((d) => d.querySelector<UiDataGrid<Person>>('ui-data-grid')!);
    Object.assign(el, { columns, rows: people });
    await loaded(el, '.rz');
    await focusFirst(el);
    await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    expect(el.columnWidths).toEqual({ name: 166 });
  });

  test('cancelling ui-column-resize puts the width back; at a bound nothing fires', async () => {
    const el = await grid({
      resizable: true,
      columns: [{ id: 'name', header: 'Name', width: 40 }],
    });
    await loaded(el, '.rz');
    const spy = vi.fn((e: Event) => e.preventDefault());
    el.addEventListener('ui-column-resize', spy);
    await focusFirst(el);
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await el.updateComplete;
    expect(spy).toHaveBeenCalledTimes(1);
    expect(el.columnWidths).toEqual({});
    expect(width(el, 'Name')).toBe(40);
    await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    expect(spy).toHaveBeenCalledTimes(1);
  });

  test('setting columnWidths from code resizes without an event; Alt+arrows do nothing unless resizable', async () => {
    const el = await grid();
    const spy = vi.fn();
    el.addEventListener('ui-column-resize', spy);
    el.columnWidths = { age: 90 };
    await el.updateComplete;
    expect(width(el, 'Age')).toBe(90);
    await focusFirst(el);
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(el.columnWidths).toEqual({ age: 90 });
    expect(spy).not.toHaveBeenCalled();
  });
});

const headerNames = (el: HTMLElement) =>
  [...root(el).querySelectorAll<HTMLElement>('[role="columnheader"]')].map((h) =>
    h.textContent!.trim(),
  );
const menuPanel = (el: HTMLElement) => root(el).querySelector<HTMLElement>('.menu')!;
const menuItems = (el: HTMLElement) =>
  [...menuPanel(el).querySelectorAll<HTMLElement>('[role="menuitem"]')].map((i) =>
    i.textContent!.trim(),
  );

describe('ui-data-grid column reorder and pinning', () => {
  test('reorderable adds a column menu button per header: not a tab stop, with the Alt+ArrowDown shortcut', async () => {
    const el = await grid({ reorderable: true });
    await loaded(el, '.cm');
    expect(el).toHaveAttribute('reorderable');
    const button = page.getByRole('button', { name: 'Name column options' });
    await expect.element(button).toHaveAttribute('aria-haspopup', 'menu');
    await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    await expect.element(button).toHaveAttribute('tabindex', '-1');
    await expect
      .element(page.getByRole('button', { name: 'Name', exact: true }))
      .toHaveAttribute('aria-keyshortcuts', 'Alt+ArrowDown');
  });

  test('Alt+Shift+ArrowRight moves the column, fires ui-column-move and focus follows it', async () => {
    const el = await grid({ reorderable: true });
    await loaded(el, '.cm');
    const spy = vi.fn();
    el.addEventListener('ui-column-move', spy);
    await focusFirst(el);
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}');
    await el.updateComplete;
    expect(headerNames(el)).toEqual(['Age', 'Name', 'Team']);
    expect(spy).toHaveBeenCalledTimes(1);
    expect((spy.mock.lastCall![0] as CustomEvent).detail).toEqual({
      column: 'name',
      columnOrder: ['age', 'name', 'team'],
      columnPinning: {},
    });
    expect(el.columnOrder).toEqual(['age', 'name', 'team']);
    expect(rowText(dataRows(el)[0]!)).toEqual(['36 y', 'Ada', 'core']);
    await expect.poll(() => at(el)).toEqual([0, 1]);
    expect(active(el)!.textContent!.trim()).toBe('Name');
    await expect
      .poll(() => document.querySelector('[data-ui-announcer="polite"]')?.textContent)
      .toBe('Name, column 2');
    // Back again, then nothing past the first place.
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}{/Alt}');
    await el.updateComplete;
    expect(headerNames(el)).toEqual(['Name', 'Age', 'Team']);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  test('moves stay within the pinned group; Alt+Shift+ArrowLeft moves right in RTL', async () => {
    const el = await fixture<UiDataGrid<Person>>(
      html`<div dir="rtl"><ui-data-grid label="People" reorderable></ui-data-grid></div>`,
    ).then((d) => d.querySelector<UiDataGrid<Person>>('ui-data-grid')!);
    Object.assign(el, {
      columns: columns.map((c) => (c.id === 'name' ? { ...c, pinned: 'start' as const } : c)),
      rows: people,
    });
    await loaded(el, '.cm');
    await focusFirst(el);
    // Name is alone in its pinned group: it cannot move.
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowLeft}{/Shift}{/Alt}');
    expect(el.columnOrder).toEqual([]);
    await userEvent.keyboard('{ArrowLeft}');
    expect(active(el)!.textContent!.trim()).toBe('Age');
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowLeft}{/Shift}{/Alt}');
    await el.updateComplete;
    expect(headerNames(el)).toEqual(['Name', 'Team', 'Age']);
  });

  test('dragging a header onto another moves the column without sorting', async () => {
    const el = await grid({ reorderable: true });
    await loaded(el, '.cm');
    const move = vi.fn();
    const sort = vi.fn();
    el.addEventListener('ui-column-move', move);
    el.addEventListener('ui-sort-change', sort);
    await userEvent.dragAndDrop(headerCell(el, 'Name'), headerCell(el, 'Team'));
    await el.updateComplete;
    expect(move).toHaveBeenCalledTimes(1);
    expect(headerNames(el)).toEqual(['Age', 'Team', 'Name']);
    expect(sort).not.toHaveBeenCalled();
    expect(root(el).querySelector('[data-drag],[data-drop]')).toBeNull();
    // A plain click still sorts.
    await userEvent.click(page.getByRole('button', { name: 'Age', exact: true }));
    expect(sort).toHaveBeenCalledTimes(1);
  });

  test('Alt+ArrowDown opens the column menu; its items move, pin and unpin; Escape returns to the header', async () => {
    const el = await grid({ reorderable: true });
    await loaded(el, '.cm');
    await focusFirst(el);
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await expect.element(page.getByRole('menu', { name: 'Name column options' })).toBeVisible();
    expect(menuItems(el)).toEqual(['Move right', 'Pin to the left', 'Pin to the right']);
    await expect.poll(() => active(el)?.textContent!.trim()).toBe('Move right');
    await expect
      .element(page.getByRole('button', { name: 'Name column options' }))
      .toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{ArrowDown}');
    expect(active(el)!.textContent!.trim()).toBe('Pin to the left');
    await userEvent.keyboard('{End}{Home}{ArrowUp}');
    expect(active(el)!.textContent!.trim()).toBe('Pin to the right');
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => menuPanel(el).matches(':popover-open')).toBe(false);
    await expect.poll(() => active(el)?.textContent!.trim()).toBe('Name');

    // Pin Team to the right edge from its menu, then unpin it.
    const spy = vi.fn();
    el.addEventListener('ui-column-move', spy);
    await userEvent.click(page.getByRole('button', { name: 'Age column options' }));
    await userEvent.click(page.getByRole('menuitem', { name: 'Pin to the left' }));
    await el.updateComplete;
    expect(el.columnPinning).toEqual({ age: 'start' });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(headerCell(el, 'Age')).toHaveAttribute('data-ps', '0');
    await expect.poll(() => active(el)?.textContent!.trim()).toBe('Age');
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await expect.poll(() => menuItems(el)).toEqual(['Pin to the right', 'Unpin']);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await el.updateComplete;
    expect(el.columnPinning).toEqual({ age: false });
    expect(headerCell(el, 'Age').hasAttribute('data-ps')).toBe(false);
  });

  test('the menu opens next to its button, in LTR and RTL', async () => {
    for (const dir of ['ltr', 'rtl']) {
      const el = await fixture<UiDataGrid<Person>>(
        html`<div dir=${dir} style="padding: 40px">
          <ui-data-grid label="People" reorderable></ui-data-grid>
        </div>`,
      ).then((d) => d.querySelector<UiDataGrid<Person>>('ui-data-grid')!);
      Object.assign(el, { columns, rows: people });
      await loaded(el, '.cm');
      const button = root(el).querySelector<HTMLElement>('[data-c="1"] .cm')!;
      await userEvent.click(button);
      await expect.poll(() => menuPanel(el).matches(':popover-open')).toBe(true);
      await frame();
      const b = button.getBoundingClientRect();
      const m = menuPanel(el).getBoundingClientRect();
      expect(Math.abs(m.top - b.bottom)).toBeLessThan(8);
      if (dir === 'ltr') expect(Math.abs(m.right - b.right)).toBeLessThan(2);
      else expect(Math.abs(m.left - b.left)).toBeLessThan(2);
      await userEvent.keyboard('{Escape}');
    }
  });

  test('a resizable grid without reorderable offers Wider and Narrower in the menu', async () => {
    const el = await grid({ resizable: true });
    await loaded(el, '.cm');
    await userEvent.click(page.getByRole('button', { name: 'Age column options' }));
    await expect.poll(() => menuItems(el)).toEqual(['Wider', 'Narrower']);
    await userEvent.click(page.getByRole('menuitem', { name: 'Wider' }));
    expect(el.columnWidths).toEqual({ age: 166 });
  });

  test('cancelling ui-column-move keeps the columns; setting the order from code fires nothing', async () => {
    const el = await grid({ reorderable: true });
    await loaded(el, '.cm');
    const spy = vi.fn((e: Event) => e.preventDefault());
    el.addEventListener('ui-column-move', spy);
    await focusFirst(el);
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}');
    await el.updateComplete;
    expect(spy).toHaveBeenCalledTimes(1);
    expect(headerNames(el)).toEqual(['Name', 'Age', 'Team']);
    el.columnOrder = ['team'];
    el.columnPinning = { age: 'end' };
    await el.updateComplete;
    expect(headerNames(el)).toEqual(['Team', 'Name', 'Age']);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  test('without reorderable, Alt+Shift+arrows and Alt+ArrowDown do nothing', async () => {
    const el = await grid();
    await focusFirst(el);
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{ArrowDown}{/Alt}');
    await el.updateComplete;
    expect(el.columnOrder).toEqual([]);
    expect(root(el).querySelector('.menu')).toBeNull();
  });
});

const editColumns: ColumnDef<Person>[] = [
  { id: 'name', header: 'Name', editable: true },
  { id: 'age', header: 'Age', field: 'age', editable: (p) => p.id !== 'c' },
  { id: 'team', header: 'Team' },
];
const fresh = () => people.map((p) => ({ ...p }));
const editor = (el: HTMLElement) => root(el).querySelector<HTMLInputElement>('input.e');
/** Focuses data cell (row index, column) and waits for the update. */
const focusCell = async (el: UiDataGrid<Person>, index: number, c: number) => {
  root(el)
    .querySelector<HTMLElement>(`[data-r="${index + 1}"] > [data-c="${c}"]`)!
    .focus();
  await el.updateComplete;
};

describe('ui-data-grid inline editing', () => {
  test('Enter edits an editable cell; typing and Enter commits through ui-cell-edit-commit', async () => {
    const rows = fresh();
    const el = await grid({ columns: editColumns, rows });
    await loaded(el, '[aria-readonly]');
    const spy = vi.fn();
    el.addEventListener('ui-cell-edit-commit', spy);
    await focusCell(el, 1, 0);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => active(el)).toBe(editor(el));
    await expect.element(page.getByRole('textbox', { name: 'Name' })).toHaveValue('Grace');
    // The text is selected, so typing replaces it.
    await userEvent.keyboard('Hopper{Enter}');
    await el.updateComplete;
    expect(spy).toHaveBeenCalledTimes(1);
    expect((spy.mock.lastCall![0] as CustomEvent).detail).toEqual({
      row: rows[1],
      key: 'b',
      column: 'name',
      index: 1,
      value: 'Hopper',
      oldValue: 'Grace',
    });
    expect(rows[1]!.name).toBe('Hopper');
    expect(editor(el)).toBeNull();
    expect(rowText(dataRows(el)[1]!)[0]).toBe('Hopper');
    expect(at(el)).toEqual([2, 0]);
    expect(active(el)!.getAttribute('role')).toBe('gridcell');
  });

  test('F2 edits too; Escape cancels without an event', async () => {
    const rows = fresh();
    const el = await grid({ columns: editColumns, rows });
    await loaded(el, '[aria-readonly]');
    const spy = vi.fn();
    el.addEventListener('ui-cell-edit-commit', spy);
    await focusCell(el, 0, 0);
    await userEvent.keyboard('{F2}');
    await expect.poll(() => editor(el)).not.toBeNull();
    await userEvent.keyboard('Lovelace{Escape}');
    await el.updateComplete;
    expect(spy).not.toHaveBeenCalled();
    expect(rows[0]!.name).toBe('Ada');
    expect(editor(el)).toBeNull();
    expect(at(el)).toEqual([1, 0]);
  });

  test('cancelling ui-cell-edit-commit keeps the old value', async () => {
    const rows = fresh();
    const el = await grid({ columns: editColumns, rows });
    await loaded(el, '[aria-readonly]');
    el.addEventListener('ui-cell-edit-commit', (e) => e.preventDefault());
    await focusCell(el, 0, 0);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => editor(el)).not.toBeNull();
    await userEvent.keyboard('Nope{Enter}');
    await el.updateComplete;
    expect(rows[0]!.name).toBe('Ada');
    expect(rowText(dataRows(el)[0]!)[0]).toBe('Ada');
  });

  test('a number value gets a number editor and commits a number; leaving the editor commits', async () => {
    const rows = fresh();
    const el = await grid({ columns: editColumns, rows });
    await loaded(el, '[aria-readonly]');
    const spy = vi.fn();
    el.addEventListener('ui-cell-edit-commit', spy);
    await focusCell(el, 0, 1);
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('spinbutton', { name: 'Age' })).toHaveValue(36);
    await userEvent.keyboard('37');
    // Clicking another cell commits and moves focus there.
    await userEvent.click(page.getByRole('gridcell', { name: 'web' }));
    await el.updateComplete;
    expect((spy.mock.lastCall![0] as CustomEvent).detail).toMatchObject({
      value: 37,
      oldValue: 36,
    });
    expect(rows[0]!.age).toBe(37);
    expect(at(el)).toEqual([2, 2]);
  });

  test('the editor keeps focus across an update', async () => {
    const el = await grid({ columns: editColumns, rows: fresh() });
    await loaded(el, '[aria-readonly]');
    await focusCell(el, 0, 0);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => editor(el)).not.toBeNull();
    const input = editor(el)!;
    el.requestUpdate();
    await el.updateComplete;
    await frame();
    expect(active(el)).toBe(input);
  });

  test('non-editable cells are aria-readonly and Enter activates their row; a double click edits', async () => {
    const el = await grid({ columns: editColumns, rows: fresh() });
    await loaded(el, '[aria-readonly]');
    const cell = (index: number, c: number) =>
      root(el).querySelector<HTMLElement>(`[data-r="${index + 1}"] > [data-c="${c}"]`)!;
    expect(cell(0, 0).hasAttribute('aria-readonly')).toBe(false);
    expect(cell(2, 1)).toHaveAttribute('aria-readonly', 'true');
    expect(cell(0, 2)).toHaveAttribute('aria-readonly', 'true');
    const activate = vi.fn();
    el.addEventListener('ui-row-activate', activate);
    await focusCell(el, 2, 1);
    await userEvent.keyboard('{Enter}');
    expect(activate).toHaveBeenCalledTimes(1);
    expect(editor(el)).toBeNull();
    await userEvent.dblClick(cell(1, 1));
    await expect.poll(() => active(el)).toBe(editor(el));
    expect(activate).toHaveBeenCalledTimes(1);
  });

  test('committing an unchanged value or setting rows from code fires nothing', async () => {
    const el = await grid({ columns: editColumns, rows: fresh() });
    await loaded(el, '[aria-readonly]');
    const spy = vi.fn();
    el.addEventListener('ui-cell-edit-commit', spy);
    await focusCell(el, 0, 0);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => editor(el)).not.toBeNull();
    await userEvent.keyboard('{Enter}');
    el.rows = fresh().reverse();
    await el.updateComplete;
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('ui-data-grid CSV export', () => {
  test('exportCsv() gives the sorted and filtered rows and the visible columns in display order', async () => {
    const el = await grid({
      selection: 'multiple',
      sort: [{ id: 'age', direction: 'desc' }],
      filters: [{ id: 'team', type: 'set', values: ['core', 'data'] }],
      columnOrder: ['team'],
    });
    const csv = await el.exportCsv();
    // `format` is used; the selection column is not data.
    expect(csv).toBe('Team,Name,Age\r\ndata,Alan,41 y\r\ncore,Ada,36 y\r\n');
  });

  test('options: selected rows, every column, a delimiter, formatters and the formula guard', async () => {
    const el = await grid({
      selection: 'multiple',
      selected: ['b'],
      rows: [...people, { id: 'd', name: '=SUM(A1)', age: -3, team: 'web' }],
    });
    expect(await el.exportCsv({ rows: 'selected', header: false })).toBe('Grace,25 y,web\r\n');
    const all = await el.exportCsv({
      delimiter: ';',
      useColumnFormat: false,
      formatters: { team: (v) => String(v).toUpperCase() },
    });
    expect(all.split('\r\n').at(-2)).toBe("'=SUM(A1);-3;WEB");
  });

  test('filename downloads the CSV; exporting fires no event', async () => {
    const el = await grid();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const url = vi.spyOn(URL, 'createObjectURL');
    const events = vi.fn();
    for (const type of ['ui-sort-change', 'ui-filter-change', 'ui-selection-change'])
      el.addEventListener(type, events);
    await el.exportCsv({ filename: 'people.csv' });
    expect(click).toHaveBeenCalledTimes(1);
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe('people.csv');
    const blob = url.mock.calls[0]![0] as Blob;
    expect(blob.type).toBe('text/csv;charset=utf-8');
    expect(await blob.text()).toContain('Name,Age,Team');
    expect(events).not.toHaveBeenCalled();
  });
});

/** A fake server over `count` rows: sorts by `sort[0]`, filters names by a text filter. */
function server(count = 1000) {
  const all = many(count);
  const requests: ServerRowRequest[] = [];
  const pending: (() => void)[] = [];
  let hold = false;
  const source: ServerDataSource<Person> = {
    getRows: vi.fn((req: ServerRowRequest) => {
      requests.push(req);
      let rows = all;
      const text = req.filters.find((f) => f.type === 'text');
      if (text?.type === 'text') rows = rows.filter((r) => r.name.includes(text.value));
      const sort = req.sort[0];
      if (sort) {
        const key = sort.id as keyof Person;
        rows = [...rows].sort((a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0));
        if (sort.direction === 'desc') rows.reverse();
      }
      const result = { rows: rows.slice(req.start, req.end), total: rows.length };
      if (!hold) return Promise.resolve(result);
      return new Promise<typeof result>((resolve) => pending.push(() => resolve(result)));
    }),
  };
  return {
    source,
    requests,
    /** Holds responses until `release()`. */
    hold: () => (hold = true),
    release: () => {
      hold = false;
      pending.splice(0).forEach((resolve) => resolve());
    },
  };
}
/** Each rendered row's first non-empty cell, in row order. */
const firstTexts = (el: HTMLElement) =>
  dataRows(el)
    .sort((a, b) => Number(a.dataset.r) - Number(b.dataset.r))
    .map((row) => rowText(row).find((t) => t !== ''));
const bodyOf = (el: HTMLElement) => root(el).querySelector('[role="grid"]')!;

describe('ui-data-grid server data source', () => {
  test('rows come from dataSource.getRows for the rows in view; the total sets aria-rowcount', async () => {
    const fake = server();
    const el = await grid({ rows: [], dataSource: fake.source });
    await expect.poll(() => firstTexts(el)[0]).toBe('Person 0');
    expect(bodyOf(el)).toHaveAttribute('aria-rowcount', '1001');
    // Before the view is known: the first 100 rows.
    expect(fake.requests).toHaveLength(1);
    expect(fake.requests[0]).toMatchObject({ start: 0, end: 100, sort: [], filters: [] });
    expect(fake.requests[0]!.signal).toBeInstanceOf(AbortSignal);
    // Then the rows in view (with overscan) plus one view more, not all 1,000.
    el.scrollToIndex(600, 'start');
    await expect.poll(() => firstTexts(el)).toContain('Person 600');
    const { start, end } = fake.requests.at(-1)!;
    expect(start).toBeLessThanOrEqual(600);
    expect(start).toBeGreaterThan(580);
    expect(end - start).toBeGreaterThan(dataRows(el).length);
    expect(end - start).toBeLessThan(2 * dataRows(el).length + 2);
  });

  test('while loading the grid is busy, the total is unknown and rows are placeholders', async () => {
    const fake = server();
    fake.hold();
    const el = await grid({ rows: [], dataSource: fake.source });
    await expect.poll(() => bodyOf(el).getAttribute('aria-busy')).toBe('true');
    expect(bodyOf(el)).toHaveAttribute('aria-rowcount', '-1');
    fake.release();
    await expect.poll(() => bodyOf(el).hasAttribute('aria-busy')).toBe(false);
    // Scrolling far shows placeholders until the rows arrive.
    fake.hold();
    el.scrollToIndex(500, 'start');
    await expect.poll(() => root(el).querySelector('.r[data-loading]')).not.toBeNull();
    expect(bodyOf(el)).toHaveAttribute('aria-busy', 'true');
    fake.release();
    await expect.poll(() => firstTexts(el)).toContain('Person 500');
    expect(root(el).querySelector('.r[data-loading]')).toBeNull();
  });

  test('sorting and filtering go to the server; superseded requests are aborted', async () => {
    const fake = server();
    const el = await grid({ rows: [], dataSource: fake.source });
    await expect.poll(() => firstTexts(el)[0]).toBe('Person 0');
    const sort = vi.fn();
    el.addEventListener('ui-sort-change', sort);
    fake.hold();
    await userEvent.click(page.getByRole('button', { name: 'Name', exact: true }));
    await userEvent.click(page.getByRole('button', { name: 'Name', exact: true }));
    expect(sort).toHaveBeenCalledTimes(2);
    await expect
      .poll(() => fake.requests.at(-1)!.sort)
      .toEqual([{ id: 'name', direction: 'desc' }]);
    el.filters = [{ id: 'name', type: 'text', value: 'Person 99' }];
    await expect.poll(() => fake.requests.at(-1)!.filters).toEqual(el.filters);
    // The request for the sort alone was aborted.
    expect(fake.requests.at(-2)!.signal.aborted).toBe(true);
    fake.release();
    await expect.poll(() => bodyOf(el).getAttribute('aria-rowcount')).toBe('12');
    expect(firstTexts(el)[0]).toBe('Person 999');
  });

  test('rows select by key; "select all" and Ctrl+A are client-only', async () => {
    const fake = server();
    const el = await grid({ rows: [], dataSource: fake.source, selection: 'multiple' });
    await expect.poll(() => firstTexts(el)[0]).toBe('Person 0');
    expect(root(el).querySelector('[role="columnheader"] input')).toBeNull();
    await userEvent.click(page.getByRole('checkbox', { name: 'Select Person 1', exact: true }));
    expect(el.selected).toEqual(['1']);
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(el.selected).toEqual(['1']);
  });

  test('exportCsv() asks the data source for the whole result', async () => {
    const fake = server(30);
    const el = await grid({
      rows: [],
      dataSource: fake.source,
      selection: 'multiple',
      selected: ['2'],
      columns: [{ id: 'name', header: 'Name' }],
    });
    await expect.poll(() => firstTexts(el)[0]).toBe('Person 0');
    const csv = await el.exportCsv();
    expect(fake.requests.at(-1)).toMatchObject({ start: 0, end: 30 });
    expect(csv.split('\r\n')).toHaveLength(32);
    expect(await el.exportCsv({ rows: 'selected', header: false })).toBe('Person 2\r\n');
  });

  test('removing dataSource goes back to the rows; disconnecting aborts the request in flight', async () => {
    const fake = server();
    const el = await grid({ dataSource: fake.source });
    await expect.poll(() => firstTexts(el)[0]).toBe('Person 0');
    el.dataSource = undefined;
    await el.updateComplete;
    expect(firstTexts(el)).toEqual(['Ada', 'Grace', 'Alan']);
    fake.hold();
    el.dataSource = fake.source;
    await expect.poll(() => fake.requests.length).toBeGreaterThan(1);
    const inflight = fake.requests.at(-1)!;
    el.remove();
    expect(inflight.signal.aborted).toBe(true);
    // Connecting again loads again.
    document.body.append(el);
    fake.release();
    await expect.poll(() => fake.requests.at(-1)).not.toBe(inflight);
  });
});

describe('forced colours', () => {
  test('a selected row keeps its text readable on Highlight', async (context) => {
    const el = await grid({ selection: 'multiple', selected: ['b'] });
    await withForcedHighlight(context, async () => {
      await expect
        .poll(() => root(el).querySelector('.r[data-selected] > [role="gridcell"]'))
        .not.toBeNull();
      const cell = root(el).querySelector('.r[data-selected] > [role="gridcell"]')!;
      expect(highlightPaint(cell)).toEqual({ highlight: true, adjust: 'none' });
    });
  });
});
