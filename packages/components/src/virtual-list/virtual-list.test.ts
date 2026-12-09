// Browser tests for ui-virtual-list and VirtualizerController (TDD §19, §21, §25): only the
// items in view are rendered, rows are recycled, positions in the full list are announced,
// scaled scrolling past the size cap, scrollToIndex, density row height and lifecycle.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { MAX_SIZE } from '@heliumui/core/virtualizer';

import './define.js';
import { UiVirtualList } from './virtual-list.js';

const numbers = (n: number) => Array.from({ length: n }, (_, i) => `Item ${i + 1}`);

async function list(
  count = 10_000,
  attrs = 'item-size="20" style="--ui-virtual-list-height: 200px"',
) {
  const el = await fixture<UiVirtualList<string>>(
    html`<ui-virtual-list label="Numbers" .items=${numbers(count)}></ui-virtual-list>`,
  );
  for (const attr of attrs.match(/[\w-]+="[^"]*"/g) ?? []) {
    const [name, value] = attr.split('=');
    el.setAttribute(name!, value!.slice(1, -1));
  }
  await el.updateComplete;
  await settle(el);
  return el;
}

/** Waits for the viewport measurement (ResizeObserver) and the frame-batched scroll. */
async function settle(el: UiVirtualList<string>) {
  for (let i = 0; i < 3; i++) {
    await new Promise(requestAnimationFrame);
    await el.updateComplete;
  }
}

const body = (el: HTMLElement) => el.shadowRoot!.querySelector<HTMLElement>('[part="body"]')!;
const rendered = (el: HTMLElement) => [
  ...el.shadowRoot!.querySelectorAll<HTMLElement>('[role="listitem"]'),
];
const texts = (el: HTMLElement) => rendered(el).map((item) => item.textContent!.trim());

afterEach(() => vi.restoreAllMocks());

describe('ui-virtual-list', () => {
  test('defines the tag with the documented defaults', async () => {
    const el = await fixture<UiVirtualList>(
      html`<ui-virtual-list label="Empty"></ui-virtual-list>`,
    );
    expect(customElements.get('ui-virtual-list')).toBe(UiVirtualList);
    expect(el.items).toEqual([]);
    expect(el.itemSize).toBe(0);
    expect(rendered(el)).toHaveLength(0);
  });

  test('a focusable list named by label', async () => {
    await list(50);
    await expect.element(page.getByRole('list', { name: 'Numbers' })).toBeVisible();
    expect(body(document.querySelector('ui-virtual-list')!).tabIndex).toBe(0);
  });

  test('renders only the visible items plus overscan, with positions in the full list', async () => {
    const el = await list();
    // 200px / 20px = 10 visible, + 5 overscan after.
    expect(rendered(el)).toHaveLength(15);
    expect(texts(el)[0]).toBe('Item 1');
    const first = rendered(el)[0]!;
    expect(first.getAttribute('aria-posinset')).toBe('1');
    expect(first.getAttribute('aria-setsize')).toBe('10000');
    expect(body(el).scrollHeight).toBe(200_000);
  });

  test('scrolling moves the window and recycles the rendered rows', async () => {
    const el = await list();
    const nodes = rendered(el);
    body(el).scrollTop = 20 * 500;
    await settle(el);
    expect(texts(el)[0]).toBe('Item 496');
    expect(rendered(el)).toHaveLength(20);
    expect(rendered(el).slice(0, 15)).toEqual(nodes);
    // The first visible item sits at the top of the viewport.
    const item = rendered(el).find((node) => node.textContent!.trim() === 'Item 501')!;
    const gap = item.getBoundingClientRect().top - body(el).getBoundingClientRect().top;
    expect(Math.abs(gap)).toBeLessThan(2);
  });

  test('renderItem draws each item', async () => {
    const el = await list(100);
    el.renderItem = (item, index) => html`<b>${index}: ${item}</b>`;
    await el.updateComplete;
    expect(rendered(el)[2]!.querySelector('b')!.textContent).toBe('2: Item 3');
  });

  test('fewer items than fit render all of them; new items re-window without scrolling', async () => {
    const el = await list(3);
    expect(texts(el)).toEqual(['Item 1', 'Item 2', 'Item 3']);
    el.items = numbers(1000);
    await el.updateComplete;
    expect(rendered(el)).toHaveLength(15);
  });

  test('scrollToIndex brings an item into view, to the start or as far as needed', async () => {
    const el = await list();
    el.scrollToIndex(5000, 'start');
    await settle(el);
    expect(body(el).scrollTop).toBe(100_000);
    expect(texts(el)).toContain('Item 5001');
    el.scrollToIndex(5003);
    expect(body(el).scrollTop).toBe(100_000);
    el.scrollToIndex(5020);
    expect(body(el).scrollTop).toBe(5021 * 20 - 200);
    el.scrollToIndex(10);
    expect(body(el).scrollTop).toBe(200);
  });

  test('a list past the size cap scrolls to its last item (scaled scrolling)', async () => {
    const el = await list(1_000_000, 'item-size="36" style="--ui-virtual-list-height: 360px"');
    expect(body(el).scrollHeight).toBe(MAX_SIZE);
    body(el).scrollTop = MAX_SIZE;
    await settle(el);
    const last = rendered(el).at(-1)!;
    expect(last.textContent!.trim()).toBe('Item 1000000');
    const bottom = body(el).getBoundingClientRect().bottom;
    expect(Math.abs(last.getBoundingClientRect().bottom - bottom)).toBeLessThan(2);
  });

  test('without item-size, items take the density row height', async () => {
    const el = await list(100, 'style="--ui-row-height: 50px; --ui-virtual-list-height: 200px"');
    expect(rendered(el)[0]!.getBoundingClientRect().height).toBe(50);
    expect(rendered(el)).toHaveLength(9);
    el.style.setProperty('--ui-row-height', '25px');
    await settle(el);
    expect(rendered(el)[0]!.getBoundingClientRect().height).toBe(25);
  });

  test('the label slot shows a visible label that names the list', async () => {
    await fixture(
      html`<ui-virtual-list .items=${numbers(5)}><span slot="label">Log</span></ui-virtual-list>`,
    );
    await expect.element(page.getByRole('list', { name: 'Log' })).toBeVisible();
  });

  test('warns in development without a label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await fixture(html`<ui-virtual-list></ui-virtual-list>`);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-virtual-list> needs a label'));
  });

  test('removes its scroll listener on disconnect', async () => {
    const el = await list(100);
    const scroller = body(el);
    const remove = vi.spyOn(scroller, 'removeEventListener');
    el.remove();
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
  });
});
