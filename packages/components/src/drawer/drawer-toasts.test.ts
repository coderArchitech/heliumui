// Toasts and a modal drawer (TDD §11): while the drawer is open the toast region sits in its
// `live` slot, and the drawer tells it how much of the bottom edge it covers, so toasts stack
// above the footer instead of covering its actions. Loads the tokens: the region's insets use them.
import '@heliumui/tokens/all.css';
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { describe, expect, test } from 'vitest';

import { toast } from '../toast/define.js';
import './define.js';
import type { UiDrawer } from './define.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const panel = (el: UiDrawer) => part(el, 'panel');

async function drawer() {
  const el = await fixture<UiDrawer>(html`
    <ui-drawer label="Cart">
      <p>Two items.</p>
      <button slot="footer">Check out</button>
    </ui-drawer>
  `);
  await el.updateComplete;
  return { el };
}

/**
 * Waits for the slide-in transition, then returns the panel's box. A transition the engine
 * cancels (WebKit restarts it when a style changes as the drawer opens) counts as done.
 */
async function settledRect(el: UiDrawer) {
  await Promise.allSettled(
    panel(el)
      .getAnimations()
      .map((a) => a.finished),
  );
  return panel(el).getBoundingClientRect();
}

describe('ui-drawer and toasts', () => {
  test('toasts stack above the footer of an open modal drawer, and drop back on close', async () => {
    const { el } = await drawer();
    el.show();
    await el.updateComplete;
    const { element, dismiss, closed } = toast({ message: 'Saved', duration: 0 });
    await settledRect(el);
    const footer = part(el, 'footer').getBoundingClientRect();
    const region = element.closest('ui-toast-region')!;
    const box = () => part(region, 'panel').getBoundingClientRect();
    await expect
      .poll(() => el.style.getPropertyValue('--ui-toast-region-offset'))
      .toBe(`${Math.round(footer.height)}px`);
    await expect.poll(() => box().bottom <= footer.top).toBe(true);
    el.hide();
    await el.updateComplete;
    expect(el.style.getPropertyValue('--ui-toast-region-offset')).toBe('');
    await expect.poll(() => box().bottom > footer.top).toBe(true);
    dismiss();
    await closed;
  });

  test('at the bottom, toasts stack above the whole drawer; a non-modal drawer sets nothing', async () => {
    const { el } = await drawer();
    el.placement = 'bottom';
    el.show();
    await el.updateComplete;
    const rect = await settledRect(el);
    await expect
      .poll(() => el.style.getPropertyValue('--ui-toast-region-offset'))
      .toBe(`${Math.round(rect.height)}px`);
    el.hide();
    await el.updateComplete;
    el.nonModal = true;
    el.show();
    await el.updateComplete;
    await settledRect(el);
    expect(el.style.getPropertyValue('--ui-toast-region-offset')).toBe('');
    el.hide();
    await el.updateComplete;
  });
});
