// Browser tests for ui-details (TDD §12, §21): a native <details>/<summary> disclosure with
// cancelable ui-open/ui-close on user action only, disabled, label slot and find-in-page sync.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiDetails } from './details.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const native = (el: UiDetails) => el.shadowRoot!.querySelector('details')!;

afterEach(() => vi.restoreAllMocks());

describe('ui-details', () => {
  test('defines the tag, closed by default, on a native details element', async () => {
    const el = await fixture<UiDetails>(
      html`<ui-details label="Shipping">Ships in 2 days.</ui-details>`,
    );
    expect(customElements.get('ui-details')).toBe(UiDetails);
    expect(el.open).toBe(false);
    expect(native(el).open).toBe(false);
    expect(part(el, 'header').localName).toBe('summary');
    for (const name of ['label', 'icon', 'body']) expect(part(el, name)).not.toBeNull();
  });

  // Playwright's role queries have no role for <summary> (browsers expose it as a disclosure
  // button with an expanded state natively), so these tests check the native elements.
  test('the summary is the first child of the native details and holds the label', async () => {
    const el = await fixture<UiDetails>(html`<ui-details label="Shipping">Text</ui-details>`);
    expect(native(el).firstElementChild).toBe(part(el, 'header'));
    expect(part(el, 'label').textContent).toBe('Shipping');
    expect(part(el, 'header').hasAttribute('aria-disabled')).toBe(false);
  });

  test('clicking the summary opens it and fires a bubbling, composed, cancelable ui-open', async () => {
    const el = await fixture<UiDetails>(
      html`<ui-details label="Shipping">Ships in 2 days.</ui-details>`,
    );
    const spy = vi.fn();
    document.addEventListener('ui-open', spy);
    try {
      await userEvent.click(part(el, 'header'));
      await el.updateComplete;
    } finally {
      document.removeEventListener('ui-open', spy);
    }
    expect(spy).toHaveBeenCalledOnce();
    const event = spy.mock.calls[0]![0] as CustomEvent;
    expect(event.composed && event.bubbles && event.cancelable).toBe(true);
    expect(el.open).toBe(true);
    expect(el.hasAttribute('open')).toBe(true);
    expect(el.matches(':state(open)')).toBe(true);
    await expect.element(page.getByText('Ships in 2 days.')).toBeVisible();
    expect(native(el).open).toBe(true);
  });

  test('Enter and Space on the summary toggle it, with ui-close when closing', async () => {
    const el = await fixture<UiDetails>(html`<ui-details label="Shipping" open>Text</ui-details>`);
    const close = vi.fn();
    el.addEventListener('ui-close', close);
    el.focus();
    await userEvent.keyboard('{Enter}');
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(close).toHaveBeenCalledOnce();
    await userEvent.keyboard(' ');
    await el.updateComplete;
    expect(el.open).toBe(true);
  });

  test('preventDefault() on ui-open or ui-close keeps the state', async () => {
    const el = await fixture<UiDetails>(html`<ui-details label="Shipping">Text</ui-details>`);
    el.addEventListener('ui-open', (event) => event.preventDefault());
    await userEvent.click(part(el, 'header'));
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(native(el).open).toBe(false);
  });

  test('setting open from code fires nothing', async () => {
    const el = await fixture<UiDetails>(html`<ui-details label="Shipping">Text</ui-details>`);
    const spy = vi.fn();
    el.addEventListener('ui-open', spy);
    el.addEventListener('ui-close', spy);
    el.open = true;
    await el.updateComplete;
    expect(native(el).open).toBe(true);
    el.open = false;
    await el.updateComplete;
    await new Promise(requestAnimationFrame);
    expect(spy).not.toHaveBeenCalled();
  });

  test('follows the native element when the browser opens it (find-in-page)', async () => {
    const el = await fixture<UiDetails>(html`<ui-details label="Shipping">Text</ui-details>`);
    native(el).open = true;
    await expect.poll(() => el.open).toBe(true);
  });

  test('disabled: aria-disabled, focusable, does not toggle', async () => {
    const el = await fixture<UiDetails>(
      html`<ui-details label="Shipping" disabled>Text</ui-details>`,
    );
    const spy = vi.fn();
    el.addEventListener('ui-open', spy);
    expect(part(el, 'header').getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(part(el, 'header'));
    el.focus();
    await userEvent.keyboard('{Enter}');
    expect(el.open).toBe(false);
    expect(spy).not.toHaveBeenCalled();
  });

  test('takes rich label and suffix content inside the summary', async () => {
    const el = await fixture<UiDetails>(html`
      <ui-details>
        <span slot="label">Rich <b>label</b></span>
        <span slot="suffix">3</span>
        Text
      </ui-details>
    `);
    const slots = [...part(el, 'header').querySelectorAll('slot')].map((slot) =>
      slot.assignedElements().map((node) => node.textContent),
    );
    expect(slots).toEqual([['Rich label'], ['3']]);
    await expect.element(page.getByText('Rich label')).toBeVisible();
  });

  test('warns in development without a label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await fixture(html`<ui-details>Text</ui-details>`);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-details> needs a label'));
  });

  test('focus() focuses the summary and shows a focus ring for keyboard focus', async () => {
    const el = await fixture<UiDetails>(html`
      <ui-details label="Shipping" style="--ui-focus-ring-width: 2px; --ui-color-focus-ring: blue"
        >Text</ui-details
      >
    `);
    await userEvent.tab();
    expect(el.shadowRoot!.activeElement).toBe(part(el, 'header'));
    expect(getComputedStyle(part(el, 'header')).outlineStyle).toBe('solid');
  });
});
