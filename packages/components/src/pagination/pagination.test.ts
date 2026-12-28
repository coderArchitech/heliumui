// Browser tests for ui-pagination (TDD §8, §17, §21): navigation landmark, page buttons and
// gaps, the range text, the page-size select, ui-change on user action only, RTL and strings.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { highlightPaint, withForcedHighlight } from 'test-utils/media';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { en, registerTranslation } from '@heliumui/core/localize';

import './define.js';
import { UiPagination, pageItems } from './pagination.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);
const pages = (el: UiPagination) =>
  [...el.shadowRoot!.querySelectorAll<HTMLButtonElement>('.page, .gap')].map((item) =>
    item.textContent!.trim(),
  );

async function pagination(template = html`<ui-pagination total="248" page="3"></ui-pagination>`) {
  const root = await fixture<HTMLElement>(template);
  const el = root instanceof UiPagination ? root : root.querySelector('ui-pagination')!;
  await el.updateComplete;
  return el;
}

afterEach(() => vi.restoreAllMocks());

describe('pageItems', () => {
  test('lists every page up to 7, else 7 entries with gaps as 0', () => {
    expect(pageItems(1, 1)).toEqual([1]);
    expect(pageItems(2, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(pageItems(3, 25)).toEqual([1, 2, 3, 4, 5, 0, 25]);
    expect(pageItems(12, 25)).toEqual([1, 0, 11, 12, 13, 0, 25]);
    expect(pageItems(23, 25)).toEqual([1, 0, 21, 22, 23, 24, 25]);
  });
});

describe('ui-pagination', () => {
  test('defines the tag with the documented defaults', async () => {
    const el = await pagination(html`<ui-pagination></ui-pagination>`);
    expect(customElements.get('ui-pagination')).toBe(UiPagination);
    expect([el.page, el.pageSize, el.total, el.pageCount]).toEqual([1, 10, 0, 1]);
    expect(el.pageSizes).toEqual([]);
    expect(part(el, 'label')).toBeNull();
    expect(part(el, 'field')).toBeNull();
    expect(pages(el)).toEqual(['1']);
  });

  test('is a navigation landmark with page buttons, the current one marked', async () => {
    await pagination();
    await expect.element(page.getByRole('navigation', { name: 'Pagination' })).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Page 3', exact: true }))
      .toHaveAttribute('aria-current', 'page');
    await expect.element(page.getByRole('button', { name: 'Previous page' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Next page' })).toBeVisible();
  });

  test('shows the range of items and the pages with gaps', async () => {
    const el = await pagination();
    expect(part(el, 'label')!.textContent).toBe('21–30 of 248');
    expect(pages(el)).toEqual(['1', '2', '3', '4', '5', '…', '25']);
    expect(el.pageCount).toBe(25);
  });

  test('the last page shows a short range', async () => {
    const el = await pagination(html`<ui-pagination total="248" page="25"></ui-pagination>`);
    expect(part(el, 'label')!.textContent).toBe('241–248 of 248');
  });

  test('a label names the landmark', async () => {
    await pagination(html`<ui-pagination label="Invoices pages" total="20"></ui-pagination>`);
    await expect.element(page.getByRole('navigation', { name: 'Invoices pages' })).toBeVisible();
  });

  test('clicking a page fires a bubbling, composed ui-change and shows that page', async () => {
    const el = await pagination();
    const spy = vi.fn();
    document.addEventListener('ui-change', spy);
    try {
      await userEvent.click(page.getByRole('button', { name: 'Page 5', exact: true }));
      await el.updateComplete;
    } finally {
      document.removeEventListener('ui-change', spy);
    }
    expect(spy).toHaveBeenCalledOnce();
    const event = spy.mock.calls[0]![0] as CustomEvent;
    expect(event.detail).toEqual({ page: 5, pageSize: 10 });
    expect(event.composed).toBe(true);
    expect(el.page).toBe(5);
    expect(el.getAttribute('page')).toBe('5');
    expect(pages(el)).toEqual(['1', '…', '4', '5', '6', '…', '25']);
  });

  test('previous and next move one page; at the ends they are aria-disabled and do nothing', async () => {
    const el = await pagination(html`<ui-pagination total="30" page="2"></ui-pagination>`);
    const spy = vi.fn();
    el.addEventListener('ui-change', spy);
    const next = page.getByRole('button', { name: 'Next page' });
    await userEvent.click(next);
    await el.updateComplete;
    expect(el.page).toBe(3);
    await expect.element(next).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(next, { force: true });
    expect(el.page).toBe(3);
    await userEvent.click(page.getByRole('button', { name: 'Previous page' }));
    await el.updateComplete;
    expect(el.page).toBe(2);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  test('clicking the current page fires nothing', async () => {
    const el = await pagination();
    const spy = vi.fn();
    el.addEventListener('ui-change', spy);
    await userEvent.click(page.getByRole('button', { name: 'Page 3', exact: true }));
    expect(spy).not.toHaveBeenCalled();
  });

  test('preventDefault() on ui-change keeps the current page', async () => {
    const el = await pagination();
    el.addEventListener('ui-change', (event) => event.preventDefault());
    await userEvent.click(page.getByRole('button', { name: 'Page 4', exact: true }));
    await el.updateComplete;
    expect(el.page).toBe(3);
  });

  test('setting page from code fires nothing; out-of-range pages show clamped', async () => {
    const el = await pagination();
    const spy = vi.fn();
    el.addEventListener('ui-change', spy);
    el.page = 99;
    await el.updateComplete;
    await expect
      .element(page.getByRole('button', { name: 'Page 25', exact: true }))
      .toHaveAttribute('aria-current', 'page');
    el.total = 1000;
    await el.updateComplete;
    await expect
      .element(page.getByRole('button', { name: 'Page 99', exact: true }))
      .toHaveAttribute('aria-current', 'page');
    expect(spy).not.toHaveBeenCalled();
  });

  test('the page-size select changes the size and keeps the first item in view', async () => {
    const el = await pagination();
    el.pageSizes = [10, 25, 50];
    await el.updateComplete;
    const spy = vi.fn();
    el.addEventListener('ui-change', spy);
    const select = page.getByRole('combobox', { name: 'Rows per page' });
    await expect.element(select).toHaveValue('10');
    await userEvent.selectOptions(select, '25');
    await el.updateComplete;
    expect(spy.mock.calls[0]![0].detail).toEqual({ page: 1, pageSize: 25 });
    expect(el.pageSize).toBe(25);
    expect(el.getAttribute('page-size')).toBe('25');
    expect(part(el, 'label')!.textContent).toBe('1–25 of 248');
  });

  test('a cancelled page-size change puts the select back', async () => {
    const el = await pagination();
    el.pageSizes = [10, 25];
    await el.updateComplete;
    el.addEventListener('ui-change', (event) => event.preventDefault());
    const select = page.getByRole('combobox', { name: 'Rows per page' });
    await userEvent.selectOptions(select, '25');
    await expect.element(select).toHaveValue('10');
    expect(el.pageSize).toBe(10);
  });

  test('disabled disables every button and the select', async () => {
    const el = await pagination(html`<ui-pagination total="50" disabled></ui-pagination>`);
    el.pageSizes = [10, 25];
    await el.updateComplete;
    const buttons = [...el.shadowRoot!.querySelectorAll('button')];
    expect(buttons.every((button) => button.disabled)).toBe(true);
    expect(el.shadowRoot!.querySelector('select')!.disabled).toBe(true);
  });

  test('keyboard: Tab reaches the buttons, Enter activates', async () => {
    const el = await pagination(html`<ui-pagination total="30"></ui-pagination>`);
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await el.updateComplete;
    expect(el.page).toBe(2);
  });

  test('numbers and strings follow the page language', async () => {
    registerTranslation({
      ...en,
      $code: 'xx-pg',
      pagination: 'Seiten',
      goToPage: (n) => `Seite ${n}`,
      itemRange: (a, b, t) => `${a} bis ${b} von ${t}`,
    });
    const el = await pagination(html`
      <div lang="xx-pg"><ui-pagination total="2500" page="2"></ui-pagination></div>
    `);
    await expect.element(page.getByRole('navigation', { name: 'Seiten' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Seite 2', exact: true })).toBeVisible();
    expect(part(el, 'label')!.textContent).toBe('11 bis 20 von 2,500');
  });

  test('mirrors the previous and next chevrons in RTL', async () => {
    const el = await pagination(
      html`<div dir="rtl"><ui-pagination total="30"></ui-pagination></div>`,
    );
    const svg = el.shadowRoot!.querySelector('.step svg')!;
    expect(getComputedStyle(svg).transform).not.toBe('none');
  });

  test('the page buttons wrap in a narrow container instead of overflowing it (WCAG 1.4.10)', async () => {
    const el = await pagination(
      html`<div style="inline-size: 160px">
        <ui-pagination
          total="248"
          page="12"
          style="--ui-control-height-sm: 2rem; --ui-space-1: 4px; --ui-space-2: 8px"
        ></ui-pagination>
      </div>`,
    );
    const body = el.shadowRoot!.querySelector<HTMLElement>('[part="body"]')!;
    const host = el.getBoundingClientRect();
    expect(host.width).toBeLessThanOrEqual(160);
    expect(body.getBoundingClientRect().right).toBeLessThanOrEqual(host.right + 0.5);
  });
});

describe('forced colours', () => {
  test('the current page keeps its number readable on Highlight', async (context) => {
    const el = await pagination();
    await withForcedHighlight(context, () => {
      const current = el.shadowRoot!.querySelector('[aria-current="page"]')!;
      expect(current.textContent!.trim()).toBe('3');
      expect(highlightPaint(current)).toEqual({ highlight: true, adjust: 'none' });
    });
  });
});
