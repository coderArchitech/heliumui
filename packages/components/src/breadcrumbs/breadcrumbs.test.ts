// Browser tests for ui-breadcrumbs and ui-breadcrumb-item (TDD §8, §12, §21): a navigation
// landmark with a list of links, the last item marked as the current page, collapsed middle
// items behind a button, right-to-left order.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiBreadcrumbItem, UiBreadcrumbs, breadcrumbsKeyboard } from './define.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

const trail = (max?: number, expandLabel?: string) => html`
  <ui-breadcrumbs label="Breadcrumb" max-items=${max ?? 0} expand-label=${expandLabel ?? ''}>
    <ui-breadcrumb-item href="/">Home</ui-breadcrumb-item>
    <ui-breadcrumb-item href="/products">Products</ui-breadcrumb-item>
    <ui-breadcrumb-item href="/products/laptops">Laptops</ui-breadcrumb-item>
    <ui-breadcrumb-item href="/products/laptops/pro">Pro 14</ui-breadcrumb-item>
    <ui-breadcrumb-item>Reviews</ui-breadcrumb-item>
  </ui-breadcrumbs>
`;

async function render(template = trail()) {
  const el = await fixture<UiBreadcrumbs>(template);
  const items = [...el.querySelectorAll('ui-breadcrumb-item')];
  await Promise.all(items.map((item) => item.updateComplete));
  return { el, items };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ui-breadcrumbs', () => {
  describe('rendering and semantics', () => {
    test('defines both tags with the documented defaults', async () => {
      const { el, items } = await render();
      expect(customElements.get('ui-breadcrumbs')).toBe(UiBreadcrumbs);
      expect(customElements.get('ui-breadcrumb-item')).toBe(UiBreadcrumbItem);
      expect([el.label, el.maxItems, el.expandLabel]).toEqual(['Breadcrumb', 0, '']);
      expect(items[0]!.href).toBe('/');
      expect(items.every((item) => item.getAttribute('role') === 'listitem')).toBe(true);
      expect(part(el, 'body')!.getAttribute('role')).toBe('list');
    });

    test('is a navigation landmark named by label with a list of links', async () => {
      await render();
      const nav = page.getByRole('navigation', { name: 'Breadcrumb' });
      await expect.element(nav).toBeVisible();
      await expect.element(page.getByRole('list')).toBeVisible();
      expect(page.getByRole('listitem').all()).toHaveLength(5);
      await expect
        .element(page.getByRole('link', { name: 'Products' }))
        .toHaveAttribute('href', '/products');
    });

    test('marks the last item as the current page', async () => {
      const { items } = await render();
      const current = part(items[4]!, 'control')!;
      expect(current.localName).toBe('span');
      expect(current.getAttribute('aria-current')).toBe('page');
      expect(items[4]!.matches(':state(current)')).toBe(true);
      expect(items.slice(0, 4).some((item) => item.matches(':state(current)'))).toBe(false);
      expect(part(items[3]!, 'control')!.hasAttribute('aria-current')).toBe(false);
    });

    test('a linked last item is a link marked as the current page', async () => {
      await render(html`
        <ui-breadcrumbs label="Breadcrumb">
          <ui-breadcrumb-item href="/">Home</ui-breadcrumb-item>
          <ui-breadcrumb-item href="/settings">Settings</ui-breadcrumb-item>
        </ui-breadcrumbs>
      `);
      await expect
        .element(page.getByRole('link', { name: 'Settings' }))
        .toHaveAttribute('aria-current', 'page');
    });

    test('moves the current page when items are added', async () => {
      const { el, items } = await render();
      const added = document.createElement('ui-breadcrumb-item');
      added.textContent = 'Write a review';
      el.append(added);
      await expect.poll(() => added.matches(':state(current)')).toBe(true);
      expect(items[4]!.matches(':state(current)')).toBe(false);
    });

    test('shows a separator before every item but the first', async () => {
      const { items } = await render();
      expect(part(items[0]!, 'icon')!.checkVisibility()).toBe(false);
      expect(items.slice(1).every((item) => part(item, 'icon')!.checkVisibility())).toBe(true);
      expect(part(items[1]!, 'icon')!.getAttribute('aria-hidden')).toBe('true');
    });

    test('warns without a label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-breadcrumbs aria-label="Trail"></ui-breadcrumbs>`);
      expect(warn).not.toHaveBeenCalled();
      await fixture(html`<ui-breadcrumbs></ui-breadcrumbs>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('needs a `label`'));
    });
  });

  describe('collapsing', () => {
    test('max-items shows the first item, a button and the last items', async () => {
      const { items } = await render(trail(3));
      expect(items.map((item) => item.hidden)).toEqual([false, true, true, false, false]);
      await expect.element(page.getByRole('button', { name: 'Products, Laptops' })).toBeVisible();
      expect(page.getByRole('link').all()).toHaveLength(2);
    });

    test('expand-label names the button', async () => {
      await render(trail(3, 'Show all'));
      await expect.element(page.getByRole('button', { name: 'Show all' })).toBeVisible();
    });

    test('the button shows every item and focuses the first it revealed', async () => {
      const { items } = await render(trail(2, 'Show all'));
      expect(items.map((item) => item.hidden)).toEqual([false, true, true, true, false]);
      await page.getByRole('button', { name: 'Show all' }).click();
      expect(items.every((item) => !item.hidden)).toBe(true);
      expect(active()).toBe(part(items[1]!, 'control'));
      await expect.element(page.getByRole('button', { name: 'Show all' })).not.toBeInTheDocument();
    });

    test('does not collapse a trail that fits, and changing max-items collapses again', async () => {
      const { el, items } = await render(trail(5, 'Show all'));
      expect(items.some((item) => item.hidden)).toBe(false);
      el.maxItems = 3;
      await el.updateComplete;
      expect(items.map((item) => item.hidden)).toEqual([false, true, true, false, false]);
      await page.getByRole('button', { name: 'Show all' }).click();
      el.maxItems = 4;
      await el.updateComplete;
      expect(items.map((item) => item.hidden)).toEqual([false, true, false, false, false]);
      el.maxItems = 0;
      await el.updateComplete;
      expect(items.some((item) => item.hidden)).toBe(false);
    });

    test('a max-items of 1 still shows the first and the current item', async () => {
      const { items } = await render(trail(1));
      expect(items.map((item) => item.hidden)).toEqual([false, true, true, true, false]);
    });

    test('leaves items the app hid alone', async () => {
      const { el, items } = await render(trail(3));
      items[4]!.hidden = true;
      el.maxItems = 4;
      await el.updateComplete;
      await expect.poll(() => items[3]!.matches(':state(current)')).toBe(true);
      expect(items.map((item) => item.hidden)).toEqual([false, false, false, false, true]);
      items[1]!.hidden = true;
      el.maxItems = 0;
      await el.updateComplete;
      el.maxItems = 2;
      await el.updateComplete;
      expect(items.map((item) => item.hidden)).toEqual([false, true, true, false, true]);
      el.maxItems = 0;
      await el.updateComplete;
      expect(items.map((item) => item.hidden)).toEqual([false, true, false, false, true]);
    });

    test('a removed collapsed item is shown again', async () => {
      const { items } = await render(trail(3));
      items[1]!.remove();
      await expect.poll(() => items[1]!.hidden).toBe(false);
      expect(items[2]!.hidden).toBe(true);
    });
  });

  describe('RTL', () => {
    test('items run from the right', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl">${trail()}</div>`);
      const items = [...wrapper.querySelectorAll('ui-breadcrumb-item')];
      await Promise.all(items.map((item) => item.updateComplete));
      const [first, second] = items.map((item) => item.getBoundingClientRect());
      expect(first!.left).toBeGreaterThan(second!.left);
      const separator = part(items[1]!, 'icon')!.getBoundingClientRect();
      expect(separator.left).toBeGreaterThan(
        part(items[1]!, 'control')!.getBoundingClientRect().left,
      );
    });
  });

  describe('keyboard', () => {
    test('follows breadcrumbsKeyboard', async () => {
      const { el, items } = await render(trail(3, 'Show all'));
      const nav = vi.fn((e: Event) => e.preventDefault());
      el.addEventListener('click', nav);
      await testKeyboardMap(el, breadcrumbsKeyboard, {
        setup: async ({ action }) => {
          el.maxItems = 0;
          await el.updateComplete;
          el.maxItems = 3;
          await el.updateComplete;
          // The collapsed-items button lives in the first item's shadow root.
          if (action.startsWith('On the collapsed')) {
            items[0]!.shadowRoot!.querySelector('button')!.focus();
          } else part(items[0]!, 'control')!.focus();
        },
        expect: {
          Tab: () => expect(active()).toBe(items[0]!.shadowRoot!.querySelector('button')),
          Enter: ({ action }) =>
            action.startsWith('On the collapsed')
              ? expect(active()).toBe(part(items[1]!, 'control'))
              : expect(nav).toHaveBeenCalled(),
          ' ': () => expect(active()).toBe(part(items[1]!, 'control')),
        },
      });
    });

    test('Tab moves through the visible links and the button in order', async () => {
      const { items } = await render(trail(3, 'Show all'));
      part(items[0]!, 'control')!.focus();
      await userEvent.tab();
      expect(active()).toBe(items[0]!.shadowRoot!.querySelector('button'));
      await userEvent.tab();
      expect(active()).toBe(part(items[3]!, 'control'));
    });
  });
});
