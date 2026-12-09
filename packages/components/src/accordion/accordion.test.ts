// Browser tests for ui-accordion (TDD §12, §21): single and multiple open items, the APG
// accordion keys between summaries, and lifecycle.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import './define.js';
import { UiAccordion, accordionKeyboard } from './accordion.js';
import type { UiDetails } from '../details/details.js';

const faq = (multiple = false) => html`
  <ui-accordion ?multiple=${multiple}>
    <ui-details label="Shipping">Ships in 2 days.</ui-details>
    <ui-details label="Returns">30 days.</ui-details>
    <ui-details label="Warranty">2 years.</ui-details>
  </ui-accordion>
`;

async function accordion(template = faq()) {
  const el = await fixture<UiAccordion>(template);
  await Promise.all(el.items.map((item) => item.updateComplete));
  await el.updateComplete;
  return el;
}

const summary = (item: UiDetails) => item.shadowRoot!.querySelector('summary')!;
const opened = (el: UiAccordion) => el.items.map((item) => item.open);
const focusedItem = (el: UiAccordion) =>
  el.items.findIndex((item) => item.matches(':focus-within'));

afterEach(() => vi.restoreAllMocks());

describe('ui-accordion', () => {
  test('defines ui-accordion and ui-details and lists its items', async () => {
    const el = await accordion();
    expect(customElements.get('ui-accordion')).toBe(UiAccordion);
    expect(customElements.get('ui-details')).toBeDefined();
    expect(el.items).toHaveLength(3);
    expect(el.multiple).toBe(false);
  });

  test('single mode: opening an item closes the others, without ui-close', async () => {
    const el = await accordion();
    const close = vi.fn();
    el.addEventListener('ui-close', close);
    await userEvent.click(summary(el.items[0]!));
    await userEvent.click(summary(el.items[1]!));
    await Promise.all(el.items.map((item) => item.updateComplete));
    expect(opened(el)).toEqual([false, true, false]);
    expect(close).not.toHaveBeenCalled();
  });

  test('single mode applies to items opened from code too', async () => {
    const el = await accordion();
    el.items[0]!.open = true;
    await el.items[0]!.updateComplete;
    el.items[2]!.open = true;
    await el.items[2]!.updateComplete;
    expect(opened(el)).toEqual([false, false, true]);
  });

  test('multiple: items open independently; turning it off keeps the first open one', async () => {
    const el = await accordion(faq(true));
    await userEvent.click(summary(el.items[0]!));
    await userEvent.click(summary(el.items[2]!));
    await Promise.all(el.items.map((item) => item.updateComplete));
    expect(opened(el)).toEqual([true, false, true]);
    el.multiple = false;
    await el.updateComplete;
    expect(opened(el)).toEqual([true, false, false]);
  });

  test('every key in accordionKeyboard works', async () => {
    const el = await accordion();
    await testKeyboardMap(el, accordionKeyboard, {
      setup: async () => {
        for (const item of el.items) item.open = false;
        await Promise.all(el.items.map((item) => item.updateComplete));
        el.items[1]!.focus();
      },
      expect: {
        Enter: () => expect(el.items[1]!.open).toBe(true),
        ' ': () => expect(el.items[1]!.open).toBe(true),
        ArrowDown: () => expect(focusedItem(el)).toBe(2),
        ArrowUp: () => expect(focusedItem(el)).toBe(0),
        Home: () => expect(focusedItem(el)).toBe(0),
        End: () => expect(focusedItem(el)).toBe(2),
      },
    });
  });

  test('the arrow keys wrap and skip disabled items', async () => {
    const el = await accordion();
    el.items[0]!.disabled = true;
    await el.items[0]!.updateComplete;
    el.items[2]!.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(focusedItem(el)).toBe(1);
  });

  test('ignores arrow keys from inside an item content', async () => {
    const el = await accordion(html`
      <ui-accordion>
        <ui-details label="A" open><input aria-label="Inner" /></ui-details>
        <ui-details label="B">Text</ui-details>
      </ui-accordion>
    `);
    await Promise.all(el.items.map((item) => item.updateComplete));
    el.querySelector('input')!.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(el.querySelector('input'));
  });

  test('removes its listener on disconnect', async () => {
    const el = await accordion();
    const remove = vi.spyOn(el, 'removeEventListener');
    el.remove();
    expect(remove).toHaveBeenCalledWith('keydown', expect.any(Function));
  });
});
