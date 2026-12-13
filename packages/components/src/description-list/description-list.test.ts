// Browser tests for ui-description-list (TDD §8, §12, §21): term and definition semantics,
// both layouts, several details per term, warnings and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';

import './define.js';
import { UiDescriptionList } from './description-list.js';

const dl = (el: UiDescriptionList) => el.shadowRoot!.querySelector('dl')!;
const box = (el: Element) => el.getBoundingClientRect();

// Unit tests load no token CSS; give the layout tokens values.
const tokens =
  '--ui-space-gap-md: 12px; --ui-space-gap-lg: 24px; --ui-space-1: 4px; inline-size: 400px';

const invoice = html`<dt>Invoice</dt>
  <dd>INV-2041</dd>
  <dt>Status</dt>
  <dd>Paid</dd>
  <dt>Contacts</dt>
  <dd>Ada Lovelace</dd>
  <dd>Grace Hopper</dd>`;

afterEach(() => vi.restoreAllMocks());

describe('ui-description-list', () => {
  describe('rendering', () => {
    test('defines ui-description-list with the documented defaults', async () => {
      const el = await fixture<UiDescriptionList>(
        html`<ui-description-list>${invoice}</ui-description-list>`,
      );
      expect(customElements.get('ui-description-list')).toBe(UiDescriptionList);
      expect(el.orientation).toBe('horizontal');
      expect(el.getAttribute('orientation')).toBe('horizontal');
      expect(getComputedStyle(el).display).toBe('block');
      expect(getComputedStyle(dl(el)).display).toBe('grid');
    });

    test('horizontal: each term sits beside its details', async () => {
      const el = await fixture<UiDescriptionList>(
        html`<ui-description-list style=${tokens}>${invoice}</ui-description-list>`,
      );
      const [dt1, dd1, dt2, dd2, dt3, dd3, dd4] = [...el.children];
      expect(box(dd1!).left).toBeGreaterThan(box(dt1!).right);
      expect(box(dd1!).top).toBeCloseTo(box(dt1!).top, -1);
      expect(box(dt2!).top).toBeGreaterThan(box(dd1!).bottom);
      expect(box(dd2!).left).toBe(box(dd1!).left);
      // A second detail of the same term goes under the first, in the details column.
      expect(box(dd4!).left).toBe(box(dd3!).left);
      expect(box(dd4!).top).toBeGreaterThan(box(dd3!).bottom - 1);
      expect(box(dt3!).left).toBe(box(dt1!).left);
      // Gaps from tokens: 24px between the columns, 12px between rows.
      expect(Math.round(box(dd1!).left - box(dt1!).right)).toBeGreaterThanOrEqual(24);
      expect(getComputedStyle(dl(el)).rowGap).toBe('12px');
    });

    test('vertical: details sit under their term', async () => {
      const el = await fixture<UiDescriptionList>(
        html`<ui-description-list orientation="vertical" style=${tokens}
          >${invoice}</ui-description-list
        >`,
      );
      const [dt1, dd1, dt2] = [...el.children];
      expect(box(dd1!).left).toBe(box(dt1!).left);
      expect(box(dd1!).top).toBeGreaterThanOrEqual(box(dt1!).bottom);
      expect(getComputedStyle(dd1!).marginBlockStart).toBe('4px');
      expect(getComputedStyle(dt2!).marginBlockStart).toBe('12px');
      expect(getComputedStyle(dt1!).marginBlockStart).toBe('0px');
    });

    test('switching orientation reflects and relays out', async () => {
      const el = await fixture<UiDescriptionList>(
        html`<ui-description-list style=${tokens}>${invoice}</ui-description-list>`,
      );
      el.orientation = 'vertical';
      await el.updateComplete;
      expect(el.getAttribute('orientation')).toBe('vertical');
      const [dt1, dd1] = [...el.children];
      expect(box(dd1!).left).toBe(box(dt1!).left);
    });

    test('details lose the native indent; terms use the muted label style', async () => {
      const el = await fixture<UiDescriptionList>(
        html`<ui-description-list style="--ui-color-text-muted: rgb(1, 2, 3)"
          >${invoice}</ui-description-list
        >`,
      );
      expect(getComputedStyle(el.querySelector('dd')!).marginInlineStart).toBe('0px');
      expect(getComputedStyle(el.querySelector('dt')!).color).toBe('rgb(1, 2, 3)');
    });

    test('public custom properties set the term column, gap and colour', async () => {
      const el = await fixture<UiDescriptionList>(
        html`<ui-description-list
          style="--ui-description-list-term-width: 100px; --ui-description-list-gap: 20px; --ui-description-list-term-color: rgb(4, 5, 6); --ui-space-gap-lg: 0px"
          >${invoice}</ui-description-list
        >`,
      );
      const [dt1, dd1] = [...el.children];
      expect(box(dd1!).left - box(dt1!).left).toBe(100);
      expect(getComputedStyle(dl(el)).rowGap).toBe('20px');
      expect(getComputedStyle(dt1!).color).toBe('rgb(4, 5, 6)');
    });

    test('long details wrap instead of overflowing', async () => {
      const el = await fixture<UiDescriptionList>(
        html`<ui-description-list style=${tokens}>
          <dt>URL</dt>
          <dd>https://example.com/a/very/long/path/without/any/spaces/that/must/wrap/somewhere</dd>
        </ui-description-list>`,
      );
      expect(box(el.querySelector('dd')!).right).toBeLessThanOrEqual(box(el).right + 0.5);
    });
  });

  describe('accessibility', () => {
    test('terms and details keep their roles through the shadow root', async () => {
      await fixture(html`<ui-description-list>${invoice}</ui-description-list>`);
      await expect.element(page.getByRole('term').first()).toHaveTextContent('Invoice');
      expect(page.getByRole('term').all()).toHaveLength(3);
      expect(page.getByRole('definition').all()).toHaveLength(4);
    });

    test('the native list sits in the shadow root around the slot', async () => {
      const el = await fixture<UiDescriptionList>(
        html`<ui-description-list>${invoice}</ui-description-list>`,
      );
      expect(dl(el).querySelector('slot')!.assignedElements()).toHaveLength(7);
    });

    test('warns about children other than dt and dd', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(
        html`<ui-description-list
          ><div>
            <dt>Term</dt>
            <dd>Details</dd>
          </div></ui-description-list
        >`,
      );
      expect(warn).toHaveBeenCalledWith(
        '<ui-description-list> takes only <dt> and <dd> children; found <div>.',
      );
    });

    test('dt and dd children do not warn', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-description-list>${invoice}</ui-description-list>`);
      expect(warn).not.toHaveBeenCalled();
    });
  });

  describe('RTL', () => {
    test('terms are on the right and details on the left under dir="rtl"', async () => {
      const div = await fixture<HTMLDivElement>(
        html`<div dir="rtl">
          <ui-description-list style=${tokens}>
            <dt>الحالة</dt>
            <dd>مدفوع</dd>
          </ui-description-list>
        </div>`,
      );
      const el = div.querySelector('ui-description-list')!;
      await el.updateComplete;
      const [dt, dd] = [...el.children];
      // Firefox lays boxes out on sub-pixel positions (413.99998 for 414).
      expect(box(dt!).right).toBeCloseTo(box(el).right, 1);
      expect(box(dd!).right).toBeLessThan(box(dt!).left);
    });
  });
});
