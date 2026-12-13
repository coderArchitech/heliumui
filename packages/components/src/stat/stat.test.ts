// Browser tests for ui-stat (TDD §8, §12, §21): label, value, change, trend arrows, sentiment
// colours, the screen-reader text of the change, slots and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';

import './define.js';
import { UiStat } from './stat.js';

const part = (el: UiStat, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`);
const change = (el: UiStat) => el.shadowRoot!.querySelector<HTMLElement>('.change');
const arrow = (el: UiStat) => part(el, 'icon')?.querySelector('path')?.getAttribute('d');

const colours =
  '--ui-color-text-success: rgb(0, 128, 0); --ui-color-text-danger: rgb(200, 0, 0); --ui-color-text-muted: rgb(90, 90, 90)';

describe('ui-stat', () => {
  describe('rendering', () => {
    test('defines ui-stat and shows label and value', async () => {
      const el = await fixture<UiStat>(html`<ui-stat label="Revenue" value="€ 48,200"></ui-stat>`);
      expect(customElements.get('ui-stat')).toBe(UiStat);
      expect(getComputedStyle(el).display).toBe('block');
      expect(el.getAttribute('label')).toBe('Revenue');
      expect(el.getAttribute('value')).toBe('€ 48,200');
      await expect.element(page.getByText('Revenue')).toBeVisible();
      await expect.element(page.getByText('€ 48,200')).toBeVisible();
      expect(change(el)).toBeNull();
      expect(part(el, 'hint')!.hidden).toBe(true);
    });

    test('the label sits above the value', async () => {
      const el = await fixture<UiStat>(html`<ui-stat label="Revenue" value="€ 48,200"></ui-stat>`);
      expect(part(el, 'body')!.getBoundingClientRect().top).toBeGreaterThan(
        part(el, 'label')!.getBoundingClientRect().top,
      );
    });

    test('the default slot and label slot take rich content', async () => {
      const el = await fixture<UiStat>(
        html`<ui-stat value="ignored"
          ><span slot="label">Active <abbr title="users">u.</abbr></span
          ><strong>1,204</strong></ui-stat
        >`,
      );
      expect(part(el, 'label')!.hidden).toBe(false);
      expect(part(el, 'body')!.querySelector('slot')!.assignedElements()).toEqual([
        el.querySelector('strong'),
      ]);
      await expect.element(page.getByText('ignored')).not.toBeVisible();
    });

    test('an empty label hides its wrapper', async () => {
      const el = await fixture<UiStat>(html`<ui-stat value="12"></ui-stat>`);
      expect(part(el, 'label')!.hidden).toBe(true);
    });

    test('hint attribute and hint slot show under the value', async () => {
      const el = await fixture<UiStat>(
        html`<ui-stat label="Revenue" value="1" hint="vs. last month"></ui-stat>`,
      );
      expect(part(el, 'hint')!.hidden).toBe(false);
      await expect.element(page.getByText('vs. last month')).toBeVisible();
      const slotted = await fixture<UiStat>(
        html`<ui-stat label="Revenue" value="1"
          ><span slot="hint">Since <b>May</b></span></ui-stat
        >`,
      );
      expect(part(slotted, 'hint')!.hidden).toBe(false);
    });

    test('shows the change beside the value', async () => {
      const el = await fixture<UiStat>(
        html`<ui-stat label="Revenue" value="€ 48,200" change="+12%" trend="up"></ui-stat>`,
      );
      expect(change(el)!.textContent!.trim()).toBe('+12%');
      const body = part(el, 'body')!.getBoundingClientRect();
      expect(change(el)!.getBoundingClientRect().left).toBeGreaterThan(body.right - 1);
    });

    test.each([
      ['up', 'M12 19V5m-7 7 7-7 7 7'],
      ['down', 'M12 5v14m7-7-7 7-7-7'],
      ['flat', 'M5 12h14'],
    ] as const)('trend %s draws its arrow', async (trend, d) => {
      const el = await fixture<UiStat>(
        html`<ui-stat value="1" change="x" trend=${trend}></ui-stat>`,
      );
      expect(el.getAttribute('trend')).toBe(trend);
      expect(arrow(el)).toBe(d);
      expect(part(el, 'icon')!.getAttribute('aria-hidden')).toBe('true');
    });

    test('no trend, or an unknown one, draws no arrow', async () => {
      const el = await fixture<UiStat>(html`<ui-stat value="1" change="+2"></ui-stat>`);
      expect(part(el, 'icon')).toBeNull();
      el.setAttribute('trend', 'sideways');
      await el.updateComplete;
      expect(part(el, 'icon')).toBeNull();
    });

    test.each([
      ['up', undefined, 'rgb(0, 128, 0)'],
      ['down', undefined, 'rgb(200, 0, 0)'],
      ['flat', undefined, 'rgb(90, 90, 90)'],
      [undefined, undefined, 'rgb(90, 90, 90)'],
      ['up', 'negative', 'rgb(200, 0, 0)'],
      ['down', 'positive', 'rgb(0, 128, 0)'],
      ['up', 'neutral', 'rgb(90, 90, 90)'],
    ])('trend %s with sentiment %s is %s', async (trend, sentiment, colour) => {
      const el = await fixture<UiStat>(
        html`<ui-stat value="1" change="5%" style=${colours}></ui-stat>`,
      );
      el.trend = trend as UiStat['trend'];
      el.sentiment = sentiment as UiStat['sentiment'];
      await el.updateComplete;
      expect(getComputedStyle(change(el)!).color).toBe(colour);
    });

    test('public custom properties set the change colours and value font', async () => {
      const el = await fixture<UiStat>(
        html`<ui-stat
          value="1"
          change="+1"
          trend="up"
          style="--ui-stat-positive-color: rgb(1, 2, 3); --ui-stat-value-font: 700 40px serif"
        ></ui-stat>`,
      );
      expect(getComputedStyle(change(el)!).color).toBe('rgb(1, 2, 3)');
      expect(getComputedStyle(part(el, 'body')!).fontSize).toBe('40px');
      el.trend = 'down';
      el.style.setProperty('--ui-stat-negative-color', 'rgb(4, 5, 6)');
      await el.updateComplete;
      expect(getComputedStyle(change(el)!).color).toBe('rgb(4, 5, 6)');
    });
  });

  describe('accessibility', () => {
    test('reads label, value and change in order', async () => {
      const el = await fixture<UiStat>(
        html`<ui-stat
          label="Revenue"
          value="€ 48,200"
          change="+12%"
          trend="up"
          hint="vs. May"
        ></ui-stat>`,
      );
      await expect.element(page.getByText('+12%')).toBeVisible();
      const order = ['label', 'body'].map((n) => part(el, n)!);
      expect(
        order[0]!.compareDocumentPosition(order[1]!) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    test('change-label replaces the change for screen readers', async () => {
      const el = await fixture<UiStat>(
        html`<ui-stat
          value="1"
          change="+12%"
          trend="up"
          change-label="Up 12% from last month"
        ></ui-stat>`,
      );
      expect(el.getAttribute('change-label')).toBe('Up 12% from last month');
      const visual = change(el)!.querySelector('span')!;
      expect(visual.getAttribute('aria-hidden')).toBe('true');
      const hidden = change(el)!.querySelector('.vh')!;
      expect(hidden.textContent).toBe('Up 12% from last month');
      expect(getComputedStyle(hidden).position).toBe('absolute');
    });

    test('without change-label the change text is read', async () => {
      const el = await fixture<UiStat>(html`<ui-stat value="1" change="+3"></ui-stat>`);
      expect(change(el)!.querySelector('span')!.hasAttribute('aria-hidden')).toBe(false);
      expect(change(el)!.querySelector('.vh')).toBeNull();
    });

    test('change-label alone renders the screen-reader text', async () => {
      const el = await fixture<UiStat>(
        html`<ui-stat value="1" change-label="No change"></ui-stat>`,
      );
      expect(change(el)!.querySelector('.vh')!.textContent).toBe('No change');
    });

    test('is not focusable', async () => {
      const el = await fixture<UiStat>(html`<ui-stat label="Revenue" value="1"></ui-stat>`);
      el.focus();
      expect(document.activeElement).not.toBe(el);
    });
  });

  describe('RTL', () => {
    test('the change sits to the left of the value under dir="rtl"', async () => {
      const div = await fixture<HTMLDivElement>(
        html`<div dir="rtl">
          <ui-stat label="الإيرادات" value="٤٨٬٢٠٠" change="+12%" trend="up"></ui-stat>
        </div>`,
      );
      const el = div.querySelector('ui-stat')!;
      await el.updateComplete;
      const body = part(el, 'body')!.getBoundingClientRect();
      expect(change(el)!.getBoundingClientRect().right).toBeLessThan(body.left + 1);
      // The up arrow still points up: arrows are not mirrored.
      expect(getComputedStyle(part(el, 'icon')!).transform).toBe('none');
    });
  });
});
