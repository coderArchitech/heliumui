// Browser tests for ui-visually-hidden (TDD §8, §12, §21): hidden visually, kept in the
// accessibility tree, shown while focus is inside.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiVisuallyHidden } from './visually-hidden.js';

describe('ui-visually-hidden', () => {
  test('defines ui-visually-hidden with a default slot', async () => {
    const el = await fixture<UiVisuallyHidden>(
      html`<ui-visually-hidden>Hidden text</ui-visually-hidden>`,
    );
    expect(customElements.get('ui-visually-hidden')).toBe(UiVisuallyHidden);
    expect(el.shadowRoot!.querySelector('slot:not([name])')).not.toBeNull();
  });

  test('takes no space and clips its content', async () => {
    const wrapper = await fixture<HTMLDivElement>(
      html`<div style="position: relative; inline-size: 300px">
        <ui-visually-hidden
          >A long sentence that would otherwise wrap and take space</ui-visually-hidden
        >
      </div>`,
    );
    const el = wrapper.querySelector('ui-visually-hidden')!;
    const box = el.getBoundingClientRect();
    expect(box.width).toBeLessThanOrEqual(1);
    expect(box.height).toBeLessThanOrEqual(1);
    const style = getComputedStyle(el);
    expect(style.position).toBe('absolute');
    expect(style.overflow).toBe('hidden');
    expect(style.clipPath).toBe('inset(50%)');
    expect(wrapper.getBoundingClientRect().height).toBe(0);
  });

  test('its text still names the control it is in', async () => {
    await fixture(
      html`<button>
        <svg aria-hidden="true" width="16" height="16"></svg>
        <ui-visually-hidden>Close dialog</ui-visually-hidden>
      </button>`,
    );
    await expect.element(page.getByRole('button', { name: 'Close dialog' })).toBeVisible();
  });

  test('its text stays in the accessibility tree', async () => {
    await fixture(html`<p>Price <ui-visually-hidden>excluding tax</ui-visually-hidden> 10 €</p>`);
    await expect.element(page.getByText('excluding tax')).toBeInTheDocument();
  });

  test('focusable content becomes visible while it has focus', async () => {
    // A button after it gives the second Tab somewhere to go: tabbing out of the page leaves
    // focus where it was in Firefox.
    const wrapper = await fixture<HTMLDivElement>(
      html`<div>
        <ui-visually-hidden><a href="#main">Skip to main content</a></ui-visually-hidden>
        <button>Next</button>
      </div>`,
    );
    const el = wrapper.querySelector<UiVisuallyHidden>('ui-visually-hidden')!;
    expect(el.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    await userEvent.tab();
    expect(document.activeElement).toBe(el.querySelector('a'));
    expect(getComputedStyle(el).position).toBe('static');
    expect(el.getBoundingClientRect().width).toBeGreaterThan(1);
    await userEvent.tab();
    expect(document.activeElement).toBe(wrapper.querySelector('button'));
    expect(el.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  });

  test('the element itself is not focusable', async () => {
    const el = await fixture<UiVisuallyHidden>(
      html`<ui-visually-hidden>Hidden text</ui-visually-hidden>`,
    );
    el.focus();
    expect(document.activeElement).not.toBe(el);
  });
});
