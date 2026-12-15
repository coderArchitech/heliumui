// Browser tests for ui-drawer (TDD §11, §12, §21): a modal <dialog> or a non-modal
// `popover="manual"` panel at an edge of the viewport, focus in and back, cancelable close,
// scroll lock and the modal stack for the modal drawer, placement mirrored in RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { topModal } from '@heliumui/core/modal';

import './define.js';
import { UiDrawer, drawerKeyboard } from './define.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const panel = (el: UiDrawer) => part(el, 'panel');
/**
 * The inline end of the page box: fixed positioning ends there, before the gutter that the
 * modal scroll lock keeps (`scrollbar-gutter: stable`).
 */
const vw = () => document.documentElement.getBoundingClientRect().right;

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

async function drawer(
  template = html`
    <div>
      <button id="opener">Open</button>
      <ui-drawer label="Filters">
        <p>Narrow the list.</p>
        <input aria-label="Search" id="search" />
        <button slot="footer" id="apply">Apply</button>
      </ui-drawer>
    </div>
  `,
) {
  const wrapper = await fixture<HTMLDivElement>(template);
  const el = wrapper.querySelector('ui-drawer')!;
  await el.updateComplete;
  return { wrapper, el };
}

async function openFrom(wrapper: HTMLElement, el: UiDrawer) {
  wrapper.querySelector<HTMLElement>('#opener')!.focus();
  el.open = true;
  await el.updateComplete;
}

/** Waits for the slide-in transition, then returns the panel's box. */
async function settledRect(el: UiDrawer) {
  await Promise.all(
    panel(el)
      .getAnimations()
      .map((a) => a.finished),
  );
  return panel(el).getBoundingClientRect();
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ui-drawer', () => {
  describe('rendering and semantics', () => {
    test('defines the tag with the documented defaults, closed', async () => {
      const { el } = await drawer();
      expect(customElements.get('ui-drawer')).toBe(UiDrawer);
      expect([el.open, el.label, el.placement, el.nonModal, el.lightDismiss]).toEqual([
        false,
        'Filters',
        'end',
        false,
        false,
      ]);
      expect(panel(el).localName).toBe('dialog');
      expect((panel(el) as HTMLDialogElement).open).toBe(false);
      expect(part(el, 'footer').hidden).toBe(false);
      expect(el.shadowRoot!.querySelector('slot[name="live"]')!.parentElement).toBe(panel(el));
    });

    test('is a modal dialog named by its title, with a close button', async () => {
      const { wrapper, el } = await drawer();
      await openFrom(wrapper, el);
      await expect.element(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
      await expect.element(page.getByRole('button', { name: 'Close' })).toBeVisible();
      expect(panel(el).matches(':modal')).toBe(true);
      expect(el.matches(':state(open)')).toBe(true);
    });

    test('non-modal is a popover dialog without the live slot; the page stays usable', async () => {
      const { wrapper, el } = await drawer();
      el.nonModal = true;
      await openFrom(wrapper, el);
      expect(panel(el).localName).toBe('div');
      expect(panel(el).getAttribute('popover')).toBe('manual');
      expect(panel(el).matches(':popover-open')).toBe(true);
      expect(panel(el).matches(':modal')).toBe(false);
      await expect.element(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
      expect(el.shadowRoot!.querySelector('slot[name="live"]')).toBeNull();
      expect(topModal()).toBeUndefined();
      expect(document.documentElement.style.overflow).toBe('');
      const opener = wrapper.querySelector<HTMLElement>('#opener')!;
      opener.focus();
      expect(document.activeElement).toBe(opener); // not inert
    });

    test('a rich title in the label slot names it; no footer wrapper when empty', async () => {
      const { el } = await drawer(html`
        <div>
          <ui-drawer
            ><span slot="label">Rich <em>title</em></span
            >Body</ui-drawer
          >
        </div>
      `);
      el.show();
      await el.updateComplete;
      await expect.element(page.getByRole('dialog', { name: 'Rich title' })).toBeVisible();
      expect(part(el, 'footer').hidden).toBe(true);
    });

    test('warns without a title, and aria-label names it', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { el } = await drawer(
        html`<div><ui-drawer aria-label="Settings" non-modal>Body</ui-drawer></div>`,
      );
      expect(warn).not.toHaveBeenCalled();
      el.show();
      await el.updateComplete;
      await expect.element(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
      expect(part(el, 'label').hidden).toBe(true);
      await fixture(html`<ui-drawer>Body</ui-drawer>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('needs a title'));
    });
  });

  describe('placement', () => {
    test('end sits at the right edge, start at the left, bottom along the bottom', async () => {
      const { el } = await drawer();
      el.show();
      await el.updateComplete;
      let rect = await settledRect(el);
      expect(Math.abs(rect.right - vw())).toBeLessThan(1);
      expect(rect.top).toBeLessThan(1);
      expect(Math.abs(rect.bottom - innerHeight)).toBeLessThan(1);
      el.hide();
      el.placement = 'start';
      await el.updateComplete;
      el.show();
      await el.updateComplete;
      rect = await settledRect(el);
      expect(Math.abs(rect.left)).toBeLessThan(1);
      el.hide();
      el.placement = 'bottom';
      await el.updateComplete;
      el.show();
      await el.updateComplete;
      rect = await settledRect(el);
      expect(Math.abs(rect.bottom - innerHeight)).toBeLessThan(1);
      expect(Math.abs(rect.left)).toBeLessThan(1);
      expect(Math.abs(rect.width - vw())).toBeLessThan(1);
      expect(rect.height).toBeLessThan(innerHeight);
    });

    test('mirrors start and end under dir="rtl"', async () => {
      const { el } = await drawer(html`
        <div dir="rtl"><ui-drawer label="Filters">Body</ui-drawer></div>
      `);
      el.show();
      await el.updateComplete;
      let rect = await settledRect(el);
      expect(Math.abs(rect.left)).toBeLessThan(1); // end = left in RTL
      el.hide();
      el.placement = 'start';
      await el.updateComplete;
      el.nonModal = true; // the non-modal panel mirrors the same way
      await el.updateComplete;
      el.show();
      await el.updateComplete;
      rect = await settledRect(el);
      expect(Math.abs(rect.right - vw())).toBeLessThan(1);
    });

    test('--ui-drawer-size sets the inline size, never wider than the viewport', async () => {
      const { el } = await drawer();
      el.show();
      await el.updateComplete;
      expect((await settledRect(el)).width).toBeCloseTo(24 * 16, 0);
      el.style.setProperty('--ui-drawer-size', '10rem');
      expect(panel(el).getBoundingClientRect().width).toBeCloseTo(160, 0);
      el.style.setProperty('--ui-drawer-size', '200rem');
      expect(panel(el).getBoundingClientRect().width).toBeLessThanOrEqual(vw());
    });
  });

  describe('focus', () => {
    test('moves focus to the first focusable element in the content and back on close', async () => {
      const { wrapper, el } = await drawer();
      await openFrom(wrapper, el);
      expect(active()).toBe(wrapper.querySelector('#search'));
      el.open = false;
      await el.updateComplete;
      expect(active()).toBe(wrapper.querySelector('#opener'));
    });

    test('prefers an autofocus element; non-modal moves focus in and back too', async () => {
      const { wrapper, el } = await drawer();
      wrapper.querySelector('#apply')!.setAttribute('autofocus', '');
      el.nonModal = true;
      await openFrom(wrapper, el);
      expect(active()).toBe(wrapper.querySelector('#apply'));
      el.hide();
      await el.updateComplete;
      expect(active()).toBe(wrapper.querySelector('#opener'));
    });

    test('focuses the drawer itself when the content has nothing focusable', async () => {
      const { wrapper, el } = await drawer(html`
        <div>
          <button id="opener">Open</button>
          <ui-drawer label="Note"><p>Read only.</p></ui-drawer>
        </div>
      `);
      await openFrom(wrapper, el);
      expect(active()).toBe(panel(el));
    });

    test('closing a non-modal drawer leaves focus that moved to the page', async () => {
      const { wrapper, el } = await drawer();
      el.nonModal = true;
      await openFrom(wrapper, el);
      const opener = wrapper.querySelector<HTMLElement>('#opener')!;
      const other = document.createElement('button');
      other.textContent = 'Other';
      wrapper.append(other);
      other.focus();
      await userEvent.keyboard('{Escape}');
      await el.updateComplete;
      expect(el.open).toBe(false);
      expect(document.activeElement).toBe(other);
      expect(document.activeElement).not.toBe(opener);
    });
  });

  describe('closing', () => {
    test('Escape fires a cancelable ui-close with source escape', async () => {
      const { wrapper, el } = await drawer();
      await openFrom(wrapper, el);
      const sources: string[] = [];
      document.addEventListener('ui-close', (e) => sources.push((e as CustomEvent).detail.source), {
        once: true,
      });
      await userEvent.keyboard('{Escape}');
      await el.updateComplete;
      expect(el.open).toBe(false);
      expect(sources).toEqual(['escape']);
      expect(active()).toBe(wrapper.querySelector('#opener'));
    });

    test('Escape closes a non-modal drawer; preventing ui-close keeps it open', async () => {
      const { wrapper, el } = await drawer();
      el.nonModal = true;
      await openFrom(wrapper, el);
      const prevent = (e: Event) => e.preventDefault();
      el.addEventListener('ui-close', prevent);
      await userEvent.keyboard('{Escape}');
      await el.updateComplete;
      expect(el.open).toBe(true);
      el.removeEventListener('ui-close', prevent);
      const onClose = vi.fn((e: Event) => (e as CustomEvent).detail.source);
      el.addEventListener('ui-close', onClose);
      await userEvent.keyboard('{Escape}');
      await el.updateComplete;
      expect(el.open).toBe(false);
      expect(panel(el).matches(':popover-open')).toBe(false);
      expect(onClose).toHaveReturnedWith('escape');
      expect(active()).toBe(wrapper.querySelector('#opener'));
    });

    test('preventing ui-close keeps a modal drawer open', async () => {
      const { wrapper, el } = await drawer();
      await openFrom(wrapper, el);
      el.addEventListener('ui-close', (e) => e.preventDefault());
      await userEvent.keyboard('{Escape}');
      await el.updateComplete;
      expect(el.open).toBe(true);
      await page.getByRole('button', { name: 'Close' }).click();
      expect(el.open).toBe(true);
    });

    test('the close button closes it with source close-button', async () => {
      const { wrapper, el } = await drawer();
      await openFrom(wrapper, el);
      const onClose = vi.fn((e: Event) => (e as CustomEvent).detail.source);
      el.addEventListener('ui-close', onClose);
      await page.getByRole('button', { name: 'Close' }).click();
      await el.updateComplete;
      expect(el.open).toBe(false);
      expect(onClose).toHaveReturnedWith('close-button');
    });

    test('a backdrop click closes only with light-dismiss', async () => {
      const { wrapper, el } = await drawer();
      await openFrom(wrapper, el);
      const onClose = vi.fn((e: Event) => (e as CustomEvent).detail.source);
      el.addEventListener('ui-close', onClose);
      // A click on the ::backdrop targets the <dialog> itself.
      const backdropClick = () =>
        panel(el).dispatchEvent(new MouseEvent('click', { bubbles: true }));
      backdropClick();
      expect(el.open).toBe(true);
      el.lightDismiss = true;
      await el.updateComplete;
      backdropClick();
      await el.updateComplete;
      expect(el.open).toBe(false);
      expect(onClose).toHaveReturnedWith('backdrop');
    });

    test('opening and closing from code fires nothing', async () => {
      const { el } = await drawer();
      const spy = vi.fn();
      el.addEventListener('ui-close', spy);
      el.addEventListener('ui-open', spy);
      el.show();
      await el.updateComplete;
      expect(el.open).toBe(true);
      el.hide();
      await el.updateComplete;
      el.nonModal = true;
      el.show();
      await el.updateComplete;
      el.open = false;
      await el.updateComplete;
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('modal stack and scroll lock', () => {
    test('a modal drawer locks page scrolling while open and joins the modal stack', async () => {
      const { el } = await drawer();
      el.show();
      await el.updateComplete;
      expect(document.documentElement.style.overflow).toBe('hidden');
      expect(topModal()).toBe(el);
      el.hide();
      await el.updateComplete;
      expect(document.documentElement.style.overflow).toBe('');
      expect(topModal()).toBeUndefined();
    });

    test('changing non-modal while open applies the next time it opens', async () => {
      const { el } = await drawer();
      el.show();
      await el.updateComplete;
      el.nonModal = true;
      await el.updateComplete;
      expect(panel(el).matches(':modal')).toBe(true);
      expect(topModal()).toBe(el);
      el.hide();
      await el.updateComplete;
      el.show();
      await el.updateComplete;
      expect(panel(el).matches(':popover-open')).toBe(true);
      expect(topModal()).toBeUndefined();
      expect(document.documentElement.style.overflow).toBe('');
      el.hide();
      await el.updateComplete;
    });

    test('removing an open drawer closes it and unlocks scrolling', async () => {
      const { el } = await drawer();
      el.show();
      await el.updateComplete;
      el.remove();
      expect(topModal()).toBeUndefined();
      expect(document.documentElement.style.overflow).toBe('');
    });
  });

  describe('keyboard', () => {
    test('follows drawerKeyboard', async () => {
      const { wrapper, el } = await drawer();
      await testKeyboardMap(el, drawerKeyboard, {
        setup: async () => {
          await openFrom(wrapper, el);
        },
        expect: {
          Escape: () => expect(el.open).toBe(false),
          Tab: () => expect(el.contains(active()) || el.shadowRoot!.contains(active())).toBe(true),
        },
      });
    });

    test('Tab moves from a non-modal drawer on to the page', async () => {
      const { wrapper, el } = await drawer(html`
        <div>
          <button id="opener">Open</button>
          <ui-drawer label="Filters" non-modal><button id="last">Last</button></ui-drawer>
          <button id="after">After</button>
        </div>
      `);
      await openFrom(wrapper, el);
      expect(active()).toBe(wrapper.querySelector('#last'));
      await userEvent.tab();
      expect(el.contains(active()) || el.shadowRoot!.contains(active())).toBe(false);
    });
  });
});
