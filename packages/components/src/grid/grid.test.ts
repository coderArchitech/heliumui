// Browser tests for ui-grid (TDD §8, §21): defaults, responsive columns from the grid's own
// width, `columns` as a maximum, the minimum column width, gaps, alignment, spans and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';

import './define.js';
import { UiGrid } from './grid.js';

// Unit tests load no token CSS; give the gap tokens distinct values.
const tokens = '--ui-space-gap-sm: 4px; --ui-space-gap-md: 8px; --ui-space-gap-lg: 16px';

/** A ui-grid with `count` children inside a wrapper `width` px wide. */
const grid = async (attrs: string, { width = 800, count = 6, style = '' } = {}) => {
  const wrapper = await fixture<HTMLDivElement>(
    html`<div style=${`${tokens}; inline-size: ${width}px; ${style}`}></div>`,
  );
  const el = document.createElement('ui-grid');
  for (const [, name, value] of attrs.matchAll(/([\w-]+)(?:="([^"]*)")?/g))
    el.setAttribute(name!, value ?? '');
  for (let i = 0; i < count; i++)
    el.append(Object.assign(document.createElement('div'), { textContent: `Item ${i + 1}` }));
  wrapper.append(el);
  await el.updateComplete;
  return el;
};

/** The number of columns: children whose top edge is on the first row. */
const columnCount = (el: UiGrid) => {
  const items = [...el.children];
  const top = items[0]!.getBoundingClientRect().top;
  return items.filter((item) => Math.abs(item.getBoundingClientRect().top - top) < 1).length;
};
const rect = (el: Element) => el.getBoundingClientRect();

afterEach(() => vi.restoreAllMocks());

describe('ui-grid', () => {
  describe('rendering', () => {
    test('defines ui-grid with the documented defaults', async () => {
      const el = await grid('');
      expect(customElements.get('ui-grid')).toBe(UiGrid);
      expect(el.columns).toBeUndefined();
      expect(el.gap).toBe('md');
      expect(el.align).toBe('stretch');
      const style = getComputedStyle(el);
      expect(style.display).toBe('grid');
      expect(style.rowGap).toBe('8px');
      expect(style.columnGap).toBe('8px');
      expect(style.alignItems).toBe('stretch');
    });

    test('renders only a slot and has no role', async () => {
      const el = await grid('');
      // Lit's comment markers aside, the shadow root holds one slot.
      const nodes = [...el.shadowRoot!.childNodes].filter(
        (n) =>
          n.nodeType !== Node.COMMENT_NODE &&
          !(n.nodeType === Node.TEXT_NODE && !n.textContent!.trim()),
      );
      expect(nodes.map((n) => (n as Element).outerHTML)).toEqual(['<slot></slot>']);
      expect(el.hasAttribute('role')).toBe(false);
    });

    test('reflects its properties', async () => {
      const el = await grid('');
      el.columns = 3;
      el.gap = 'lg';
      el.align = 'center';
      await el.updateComplete;
      expect(el.getAttribute('columns')).toBe('3');
      expect(el.getAttribute('gap')).toBe('lg');
      expect(el.getAttribute('align')).toBe('center');
    });
  });

  describe('responsive columns', () => {
    test('without columns, as many 16rem columns as fit (font-size 16px)', async () => {
      // 800px: floor((800 + 8) / (256 + 8)) = 3 columns.
      expect(columnCount(await grid('', { width: 800 }))).toBe(3);
      expect(columnCount(await grid('', { width: 500 }))).toBe(1);
    });

    test('--ui-grid-min-column-width sets the narrowest column', async () => {
      const el = await grid('', { style: '--ui-grid-min-column-width: 120px', width: 800 });
      // floor((800 + 8) / (120 + 8)) = 6
      expect(columnCount(el)).toBe(6);
      expect(rect(el.children[0]!).width).toBeGreaterThanOrEqual(120);
    });

    test('columns is a maximum: wide grids show exactly that many equal columns', async () => {
      const el = await grid('columns="4"', { width: 1200, count: 8 });
      expect(columnCount(el)).toBe(4);
      const widths = [...el.children].slice(0, 4).map((c) => Math.round(rect(c).width));
      expect(new Set(widths).size).toBe(1);
      expect(widths[0]).toBe(Math.round((1200 - 3 * 8) / 4));
      expect(Math.round(rect(el.children[3]!).right)).toBe(Math.round(rect(el).right));
    });

    test('columns drop as the grid narrows below the minimum width', async () => {
      const style = '--ui-grid-min-column-width: 200px';
      expect(columnCount(await grid('columns="4"', { width: 900, style }))).toBe(4);
      expect(columnCount(await grid('columns="4"', { width: 700, style }))).toBe(3);
      expect(columnCount(await grid('columns="4"', { width: 420, style }))).toBe(2);
      expect(columnCount(await grid('columns="4"', { width: 300, style }))).toBe(1);
    });

    test('--ui-grid-min-column-width: 0px keeps the columns at any width', async () => {
      const el = await grid('columns="3"', {
        width: 240,
        style: '--ui-grid-min-column-width: 0px',
      });
      expect(columnCount(el)).toBe(3);
    });

    test('every count from 1 to 12 sets that many columns', async () => {
      for (let n = 1; n <= 12; n++) {
        const el = await grid(`columns="${n}"`, {
          width: 1200,
          count: 12,
          style: '--ui-grid-min-column-width: 0px',
        });
        expect(columnCount(el)).toBe(n);
      }
    });

    test('a column is never wider than the grid', async () => {
      const el = await grid('', { width: 120 });
      expect(rect(el.children[0]!).width).toBeLessThanOrEqual(120);
      expect(el.scrollWidth).toBeLessThanOrEqual(120);
    });

    test('an invalid columns value warns and shows one column', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const el = await grid('columns="20"', {
        width: 1200,
        style: '--ui-grid-min-column-width: 0px',
      });
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('`columns` must be'));
      expect(columnCount(el)).toBe(1);
      warn.mockClear();
      el.columns = 2;
      await el.updateComplete;
      expect(warn).not.toHaveBeenCalled();
      expect(columnCount(el)).toBe(2);
    });

    test('a child spans columns with grid-column', async () => {
      const el = await grid('columns="3"', {
        width: 900,
        style: '--ui-grid-min-column-width: 0px',
      });
      (el.children[0] as HTMLElement).style.gridColumn = 'span 2';
      const first = rect(el.children[0]!);
      const second = rect(el.children[1]!);
      expect(Math.round(first.width)).toBe(Math.round(second.width * 2 + 8));
    });
  });

  describe('gap and alignment', () => {
    test('gap uses the gap tokens; --ui-grid-gap overrides it', async () => {
      const gaps = async (attrs: string, style = '') =>
        getComputedStyle(await grid(attrs, { style })).columnGap;
      expect(await gaps('gap="none"')).toBe('0px');
      expect(await gaps('gap="sm"')).toBe('4px');
      expect(await gaps('gap="lg"')).toBe('16px');
      expect(await gaps('gap="sm"', '--ui-grid-gap: 24px')).toBe('24px');
    });

    test('the gap counts in the column maximum', async () => {
      const el = await grid('columns="2" gap="lg"', {
        width: 416,
        style: '--ui-grid-min-column-width: 0px',
      });
      expect(Math.round(rect(el.children[0]!).width)).toBe(200);
    });

    test('align sets align-items', async () => {
      for (const align of ['start', 'center', 'end'] as const) {
        expect(getComputedStyle(await grid(`align="${align}"`)).alignItems).toBe(align);
      }
    });
  });

  describe('RTL', () => {
    test('columns run from the inline start (right) edge', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl" style=${`${tokens}; inline-size: 600px`}>
          <ui-grid columns="3" style="--ui-grid-min-column-width: 0px"
            ><div>A</div>
            <div>B</div></ui-grid
          >
        </div>`,
      );
      const el = wrapper.querySelector('ui-grid')!;
      await el.updateComplete;
      expect(rect(el.children[0]!).right).toBeCloseTo(rect(el).right, 0);
      expect(rect(el.children[1]!).right).toBeLessThan(rect(el.children[0]!).left);
    });
  });
});
