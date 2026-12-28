// Browser tests for ui-table (TDD §8, §12, §21): a native table rendered from data, sortable
// headers with aria-sort, single and multiple selection, events from user actions only,
// the sticky header and translated strings.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { highlightPaint, withForcedHighlight } from 'test-utils/media';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiTable, type TableColumn, type TableRow } from './table.js';

const columns: TableColumn[] = [
  { id: 'name', header: 'Name', sortable: true },
  { id: 'role', header: 'Role' },
  {
    id: 'seats',
    header: 'Seats',
    sortable: true,
    align: 'end',
    format: (value) => `${value as number} seats`,
  },
];

const rows: TableRow[] = [
  { id: 'a', name: 'Ada', role: 'Admin', seats: 12 },
  { id: 'b', name: 'Grace', role: 'Editor', seats: 3 },
  { id: 'c', name: 'Alan', role: 'Viewer', seats: 100 },
];

async function table(attrs: Partial<UiTable> = {}) {
  const el = await fixture<UiTable>(html`<ui-table label="Members"></ui-table>`);
  Object.assign(el, { columns, rows }, attrs);
  await el.updateComplete;
  return el;
}

const names = (el: UiTable) =>
  [...el.shadowRoot!.querySelectorAll('tbody th')].map((cell) => cell.textContent!.trim());
const header = (el: UiTable, i: number) =>
  el.shadowRoot!.querySelectorAll<HTMLTableCellElement>('thead th')[i]!;

afterEach(() => vi.restoreAllMocks());

describe('ui-table', () => {
  test('defines the tag with the documented defaults', async () => {
    const el = await fixture<UiTable>(html`<ui-table label="Empty"></ui-table>`);
    expect(customElements.get('ui-table')).toBe(UiTable);
    expect(el.columns).toEqual([]);
    expect(el.rows).toEqual([]);
    expect(el.selection).toBe('none');
    expect(el.selected).toEqual([]);
    expect(el.sortColumn).toBe('');
    expect(el.shadowRoot!.querySelector('[part="label"]')).toBeNull();
  });

  test('renders a native table named by label, with column and row headers', async () => {
    const el = await table();
    await expect.element(page.getByRole('table', { name: 'Members' })).toBeVisible();
    await expect.element(page.getByRole('columnheader', { name: 'Role' })).toBeVisible();
    await expect.element(page.getByRole('rowheader', { name: 'Grace' })).toBeVisible();
    expect(names(el)).toEqual(['Ada', 'Grace', 'Alan']);
    expect(el.shadowRoot!.querySelector('td[data-align="end"]')!.textContent).toBe('12 seats');
  });

  test('the label slot is a visible caption that names the table', async () => {
    const el = await fixture<UiTable>(html`<ui-table><span slot="label">Team</span></ui-table>`);
    el.columns = columns;
    el.rows = rows;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('caption[part="label"]')).not.toBeNull();
    await expect.element(page.getByRole('table', { name: 'Team' })).toBeVisible();
  });

  test('warns in development without a label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await fixture(html`<ui-table></ui-table>`);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-table> needs a label'));
  });

  test('a cell renderer and a value accessor', async () => {
    const el = await table({
      columns: [
        { id: 'name', header: 'Name', cell: (row) => html`<b>${row.name as string}</b>` },
        { id: 'upper', header: 'Upper', value: (row) => (row.name as string).toUpperCase() },
      ],
    });
    expect(el.shadowRoot!.querySelector('tbody th b')!.textContent).toBe('Ada');
    expect(el.shadowRoot!.querySelector('tbody td')!.textContent).toBe('ADA');
  });

  describe('sorting', () => {
    test('clicking a sortable header sorts ascending, then descending, with aria-sort', async () => {
      const el = await table();
      const spy = vi.fn();
      document.addEventListener('ui-sort-change', spy);
      try {
        await userEvent.click(page.getByRole('button', { name: 'Name' }));
        await el.updateComplete;
        expect(names(el)).toEqual(['Ada', 'Alan', 'Grace']);
        expect(header(el, 0).getAttribute('aria-sort')).toBe('ascending');
        await userEvent.click(page.getByRole('button', { name: 'Name' }));
        await el.updateComplete;
      } finally {
        document.removeEventListener('ui-sort-change', spy);
      }
      expect(names(el)).toEqual(['Grace', 'Alan', 'Ada']);
      expect(header(el, 0).getAttribute('aria-sort')).toBe('descending');
      expect(spy.mock.calls.map(([e]) => (e as CustomEvent).detail)).toEqual([
        { column: 'name', direction: 'ascending' },
        { column: 'name', direction: 'descending' },
      ]);
      expect(el.getAttribute('sort-column')).toBe('name');
    });

    test('numbers sort numerically', async () => {
      const el = await table();
      await userEvent.click(page.getByRole('button', { name: 'Seats' }));
      await el.updateComplete;
      expect(names(el)).toEqual(['Grace', 'Ada', 'Alan']);
      expect(header(el, 0).hasAttribute('aria-sort')).toBe(false);
    });

    test('a column without sortable has no button', async () => {
      const el = await table();
      expect(header(el, 1).querySelector('button')).toBeNull();
    });

    test('preventDefault() keeps the order', async () => {
      const el = await table();
      el.addEventListener('ui-sort-change', (event) => event.preventDefault());
      await userEvent.click(page.getByRole('button', { name: 'Name' }));
      await el.updateComplete;
      expect(names(el)).toEqual(['Ada', 'Grace', 'Alan']);
      expect(el.sortColumn).toBe('');
    });

    test('sorting from code fires nothing; manual-sort keeps the order of rows', async () => {
      const el = await table();
      const spy = vi.fn();
      el.addEventListener('ui-sort-change', spy);
      el.sortColumn = 'name';
      el.sortDirection = 'descending';
      await el.updateComplete;
      expect(names(el)).toEqual(['Grace', 'Alan', 'Ada']);
      el.manualSort = true;
      await el.updateComplete;
      expect(names(el)).toEqual(['Ada', 'Grace', 'Alan']);
      expect(header(el, 0).getAttribute('aria-sort')).toBe('descending');
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('selection', () => {
    test('multiple: row checkboxes named by the first cell, and select all', async () => {
      const el = await table({ selection: 'multiple' });
      const spy = vi.fn();
      el.addEventListener('ui-selection-change', spy);
      await userEvent.click(page.getByRole('checkbox', { name: 'Select Grace' }));
      await el.updateComplete;
      expect(el.selected).toEqual(['b']);
      expect(el.shadowRoot!.querySelector('tr[data-selected]')).not.toBeNull();
      const all = page.getByRole('checkbox', { name: 'Select all rows' });
      expect((all.element() as HTMLInputElement).indeterminate).toBe(true);
      await userEvent.click(all);
      await el.updateComplete;
      expect(el.selected).toEqual(['a', 'b', 'c']);
      await userEvent.click(all);
      await el.updateComplete;
      expect(el.selected).toEqual([]);
      expect(spy.mock.calls.map(([e]) => (e as CustomEvent).detail.selected)).toEqual([
        ['b'],
        ['a', 'b', 'c'],
        [],
      ]);
    });

    test('unchecking a row removes it from the selection', async () => {
      const el = await table({ selection: 'multiple', selected: ['a', 'c'] });
      await userEvent.click(page.getByRole('checkbox', { name: 'Select Ada' }));
      await el.updateComplete;
      expect(el.selected).toEqual(['c']);
    });

    test('single: radio buttons, one selected row', async () => {
      const el = await table({ selection: 'single', selected: ['a'] });
      await userEvent.click(page.getByRole('radio', { name: 'Select Alan' }));
      await el.updateComplete;
      expect(el.selected).toEqual(['c']);
      await expect.element(page.getByRole('radio', { name: 'Select Ada' })).not.toBeChecked();
      expect(el.shadowRoot!.querySelector('thead input')).toBeNull();
    });

    test('preventDefault() keeps the selection and puts the inputs back', async () => {
      const el = await table({ selection: 'multiple', selected: ['a'] });
      el.addEventListener('ui-selection-change', (event) => event.preventDefault());
      await userEvent.click(page.getByRole('checkbox', { name: 'Select Grace' }));
      await userEvent.click(page.getByRole('checkbox', { name: 'Select all rows' }));
      expect(el.selected).toEqual(['a']);
      await expect.element(page.getByRole('checkbox', { name: 'Select Grace' })).not.toBeChecked();
      await expect
        .element(page.getByRole('checkbox', { name: 'Select all rows' }))
        .not.toBeChecked();
    });

    test('setting selected from code checks the rows and fires nothing', async () => {
      const el = await table({ selection: 'multiple' });
      const spy = vi.fn();
      el.addEventListener('ui-selection-change', spy);
      el.selected = ['a', 'b', 'c'];
      await el.updateComplete;
      await expect.element(page.getByRole('checkbox', { name: 'Select all rows' })).toBeChecked();
      expect(spy).not.toHaveBeenCalled();
    });

    test('a custom rowKey identifies rows', async () => {
      const el = await table({
        selection: 'multiple',
        rows: [{ name: 'X' }, { name: 'Y' }],
        rowKey: (row) => `k-${row.name as string}`,
      });
      await userEvent.click(page.getByRole('checkbox', { name: 'Select Y' }));
      expect(el.selected).toEqual(['k-Y']);
    });
  });

  test('the header stays in view when the table scrolls', async () => {
    const el = await fixture<UiTable>(
      html`<ui-table label="Long" style="--ui-table-max-height: 120px"></ui-table>`,
    );
    el.columns = columns;
    el.rows = Array.from({ length: 40 }, (_, i) => ({ id: i, name: `Row ${i}`, seats: i }));
    await el.updateComplete;
    const scroller = el.shadowRoot!.querySelector<HTMLElement>('[part="body"]')!;
    const th = header(el, 0);
    const top = th.getBoundingClientRect().top;
    scroller.scrollTop = 200;
    await new Promise(requestAnimationFrame);
    expect(scroller.scrollTop).toBeGreaterThan(0);
    expect(Math.abs(th.getBoundingClientRect().top - top)).toBeLessThan(1);
  });

  test('a focused row control is not hidden under the sticky header (WCAG 2.4.11)', async () => {
    const el = await fixture<UiTable>(
      html`<ui-table
        label="Long"
        style="--ui-table-max-height: 160px; --ui-row-height: 2rem"
      ></ui-table>`,
    );
    el.columns = columns;
    el.rows = Array.from({ length: 40 }, (_, i) => ({ id: i, name: `Row ${i}`, seats: i }));
    el.selection = 'multiple';
    await el.updateComplete;
    const scroller = el.shadowRoot!.querySelector<HTMLElement>('[part="body"]')!;
    const box = page
      .getByRole('checkbox', { name: 'Select Row 3', exact: true })
      .element() as HTMLElement;
    // Scroll the row to the top of the scrollport, where the sticky header covers it.
    const row = box.closest('tr')!;
    scroller.scrollTop += row.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    await new Promise(requestAnimationFrame);
    box.focus();
    await new Promise(requestAnimationFrame);
    const headerBottom = header(el, 0).getBoundingClientRect().bottom;
    expect(box.getBoundingClientRect().top).toBeGreaterThanOrEqual(headerBottom - 1);
  });

  test('aligns end columns to the inline end in RTL', async () => {
    const root = await fixture<HTMLDivElement>(
      html`<div dir="rtl"><ui-table label="R"></ui-table></div>`,
    );
    const el = root.querySelector('ui-table')!;
    el.columns = columns;
    el.rows = rows;
    await el.updateComplete;
    const cell = el.shadowRoot!.querySelector<HTMLElement>('td[data-align="end"]')!;
    expect(getComputedStyle(cell).textAlign).toBe('end');
    expect(getComputedStyle(cell).direction).toBe('rtl');
  });
});

describe('forced colours', () => {
  test('a selected row keeps its text readable on Highlight', async (context) => {
    const el = await table({ selection: 'multiple', selected: ['b'] });
    await withForcedHighlight(context, () => {
      const row = el.shadowRoot!.querySelector('tbody tr[data-selected]')!;
      expect(highlightPaint(row)).toEqual({ highlight: true, adjust: 'none' });
    });
  });
});
