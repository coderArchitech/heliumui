// Browser tests for ui-dialog and its confirm()/alert() helpers (TDD §11, §12, §21): a modal
// <dialog> in the top layer, focus in and back, cancelable close, scroll lock, the modal stack
// and the `live` slot that keeps toasts and announcements usable.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { topModal } from '@heliumui/core/modal';

import '../input/define.js';
import './define.js';
import { UiDialog, alert, confirm, dialogKeyboard } from './define.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const panel = (el: UiDialog) => part(el, 'panel') as HTMLDialogElement;

/** The text of the `ui-*` host whose inner control has focus. */
const focusedHost = () =>
  ((active()?.getRootNode() as ShadowRoot | undefined)?.host?.textContent ?? '').trim();

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

async function dialog(
  template = html`
    <div>
      <button id="opener">Open</button>
      <ui-dialog label="Edit profile">
        <p>Change your name.</p>
        <input aria-label="Name" id="name" />
        <button slot="footer" id="save">Save</button>
      </ui-dialog>
    </div>
  `,
) {
  const wrapper = await fixture<HTMLDivElement>(template);
  const el = wrapper.querySelector('ui-dialog')!;
  await el.updateComplete;
  return { wrapper, el };
}

async function openFrom(wrapper: HTMLElement, el: UiDialog) {
  wrapper.querySelector<HTMLElement>('#opener')!.focus();
  el.open = true;
  await el.updateComplete;
}

afterEach(() => {
  vi.restoreAllMocks();
  document.querySelectorAll('body > ui-dialog').forEach((d) => d.remove());
});

describe('ui-dialog', () => {
  describe('rendering and semantics', () => {
    test('defines the tag with the documented defaults, closed', async () => {
      const { el } = await dialog();
      expect(customElements.get('ui-dialog')).toBe(UiDialog);
      expect([el.open, el.label, el.size, el.lightDismiss, el.alert]).toEqual([
        false,
        'Edit profile',
        'md',
        false,
        false,
      ]);
      expect(panel(el).open).toBe(false);
      expect(part(el, 'footer').hidden).toBe(false);
      expect(el.shadowRoot!.querySelector('slot[name="live"]')!.parentElement).toBe(panel(el));
    });

    test('is a modal dialog named by its title, with a close button', async () => {
      const { wrapper, el } = await dialog();
      await openFrom(wrapper, el);
      await expect.element(page.getByRole('dialog', { name: 'Edit profile' })).toBeVisible();
      await expect.element(page.getByRole('button', { name: 'Close' })).toBeVisible();
      expect(panel(el).matches(':modal')).toBe(true);
      expect(el.matches(':state(open)')).toBe(true);
    });

    test('alert is an alertdialog without a close button', async () => {
      const { wrapper, el } = await dialog();
      el.alert = true;
      await openFrom(wrapper, el);
      await expect.element(page.getByRole('alertdialog', { name: 'Edit profile' })).toBeVisible();
      expect(part(el, 'control')).toBeNull();
    });

    test('a rich title in the label slot names it; no footer wrapper when empty', async () => {
      const { el } = await dialog(html`
        <div>
          <button id="opener">Open</button>
          <ui-dialog
            ><span slot="label">Rich <em>title</em></span
            >Body</ui-dialog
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
      const { el } = await dialog(
        html`<div><ui-dialog aria-label="Settings">Body</ui-dialog></div>`,
      );
      expect(warn).not.toHaveBeenCalled();
      el.show();
      await el.updateComplete;
      await expect.element(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
      await fixture(html`<ui-dialog>Body</ui-dialog>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('needs a title'));
    });

    test('size and --ui-dialog-width set the width', async () => {
      const { el } = await dialog();
      const width = () => getComputedStyle(el).getPropertyValue('--_w').trim();
      expect(width()).toBe('32rem');
      el.size = 'sm';
      await el.updateComplete;
      expect(width()).toBe('24rem');
      el.size = 'lg';
      await el.updateComplete;
      expect(width()).toBe('48rem');
      el.style.setProperty('--ui-dialog-width', '15rem');
      expect(width()).toBe('15rem');
    });
  });

  describe('focus', () => {
    test('moves focus to the first focusable element in the content and back on close', async () => {
      const { wrapper, el } = await dialog();
      await openFrom(wrapper, el);
      expect(active()).toBe(wrapper.querySelector('#name'));
      el.open = false;
      await el.updateComplete;
      expect(active()).toBe(wrapper.querySelector('#opener'));
    });

    test('prefers an autofocus element, even in the footer', async () => {
      const { wrapper, el } = await dialog();
      wrapper.querySelector('#save')!.setAttribute('autofocus', '');
      await openFrom(wrapper, el);
      expect(active()).toBe(wrapper.querySelector('#save'));
    });

    test('focuses a ui-* control that delegates focus', async () => {
      const { wrapper, el } = await dialog(html`
        <div>
          <button id="opener">Open</button>
          <ui-dialog label="Rename"><ui-input label="Name"></ui-input></ui-dialog>
        </div>
      `);
      await wrapper.querySelector('ui-input')!.updateComplete;
      await openFrom(wrapper, el);
      await expect.poll(() => active()?.localName).toBe('input');
      expect((active()!.getRootNode() as ShadowRoot).host.localName).toBe('ui-input');
    });

    test('focuses the dialog itself when the content has nothing focusable', async () => {
      const { wrapper, el } = await dialog(html`
        <div>
          <button id="opener">Open</button>
          <ui-dialog label="Note"
            ><p>Read only.</p>
            <button slot="footer">OK</button></ui-dialog
          >
        </div>
      `);
      await openFrom(wrapper, el);
      expect(active()).toBe(panel(el));
    });
  });

  describe('closing', () => {
    test('Escape fires a cancelable ui-close with source escape', async () => {
      const { wrapper, el } = await dialog();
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

    test('preventing ui-close keeps it open', async () => {
      const { wrapper, el } = await dialog();
      await openFrom(wrapper, el);
      el.addEventListener('ui-close', (e) => e.preventDefault());
      await userEvent.keyboard('{Escape}');
      await el.updateComplete;
      expect(el.open).toBe(true);
      expect(panel(el).open).toBe(true);
      await page.getByRole('button', { name: 'Close' }).click();
      expect(el.open).toBe(true);
    });

    test('the close button closes it with source close-button', async () => {
      const { wrapper, el } = await dialog();
      await openFrom(wrapper, el);
      const onClose = vi.fn((e: Event) => (e as CustomEvent).detail.source);
      el.addEventListener('ui-close', onClose);
      await page.getByRole('button', { name: 'Close' }).click();
      await el.updateComplete;
      expect(el.open).toBe(false);
      expect(onClose).toHaveReturnedWith('close-button');
    });

    test('a backdrop click closes only with light-dismiss', async () => {
      const { wrapper, el } = await dialog();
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
      const { el } = await dialog();
      const spy = vi.fn();
      el.addEventListener('ui-close', spy);
      el.show();
      await el.updateComplete;
      expect(panel(el).open).toBe(true);
      el.hide();
      await el.updateComplete;
      expect(panel(el).open).toBe(false);
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('modal stack and scroll lock', () => {
    test('locks page scrolling while open and joins the modal stack', async () => {
      const { el } = await dialog();
      el.show();
      await el.updateComplete;
      expect(document.documentElement.style.overflow).toBe('hidden');
      expect(topModal()).toBe(el);
      el.hide();
      await el.updateComplete;
      expect(document.documentElement.style.overflow).toBe('');
      expect(topModal()).toBeUndefined();
    });

    test('stacked dialogs unlock only when the last closes', async () => {
      const { wrapper, el } = await dialog(html`
        <div>
          <ui-dialog label="Outer" id="outer">
            <p>Outer</p>
            <ui-dialog label="Inner" id="inner"><p>Inner</p></ui-dialog>
          </ui-dialog>
        </div>
      `);
      const inner = wrapper.querySelector<UiDialog>('#inner')!;
      el.show();
      await el.updateComplete;
      inner.show();
      await inner.updateComplete;
      expect(topModal()).toBe(inner);
      inner.hide();
      await inner.updateComplete;
      expect(topModal()).toBe(el);
      expect(document.documentElement.style.overflow).toBe('hidden');
      el.hide();
      await el.updateComplete;
      expect(document.documentElement.style.overflow).toBe('');
    });

    test('removing an open dialog closes it and unlocks scrolling', async () => {
      const { el } = await dialog();
      el.show();
      await el.updateComplete;
      el.remove();
      expect(topModal()).toBeUndefined();
      expect(document.documentElement.style.overflow).toBe('');
    });

    test('content in the live slot stays interactive while the page is inert', async () => {
      const { el } = await dialog();
      el.show();
      await el.updateComplete;
      const outside = document.createElement('button');
      outside.textContent = 'Outside';
      document.body.append(outside);
      const inside = document.createElement('button');
      inside.textContent = 'Live';
      inside.slot = 'live';
      el.append(inside);
      outside.focus();
      expect(document.activeElement).not.toBe(outside); // inert
      inside.focus();
      expect(document.activeElement).toBe(inside);
      outside.remove();
    });
  });

  describe('keyboard', () => {
    test('follows dialogKeyboard', async () => {
      const { wrapper, el } = await dialog();
      await testKeyboardMap(el, dialogKeyboard, {
        setup: async () => {
          await openFrom(wrapper, el);
        },
        expect: {
          Escape: () => expect(el.open).toBe(false),
          Tab: () => expect(el.contains(active()) || el.shadowRoot!.contains(active())).toBe(true),
        },
      });
    });
  });

  describe('confirm() and alert()', () => {
    test('confirm resolves true from the confirm button and removes the dialog', async () => {
      const opener = document.createElement('button');
      document.body.append(opener);
      opener.focus();
      const result = confirm({
        label: 'Delete 3 files?',
        message: 'You cannot undo this.',
        confirmLabel: 'Delete',
        danger: true,
      });
      const dialogEl = page.getByRole('alertdialog', { name: 'Delete 3 files?' });
      await expect.element(dialogEl).toBeVisible();
      await expect.element(page.getByText('You cannot undo this.')).toBeVisible();
      await expect.poll(focusedHost).toBe('Cancel');
      expect(document.querySelector('ui-button[variant="danger"]')!.textContent).toBe('Delete');
      await page.getByRole('button', { name: 'Delete' }).click();
      await expect(result).resolves.toBe(true);
      expect(document.querySelector('body > ui-dialog')).toBeNull();
      expect(document.activeElement).toBe(opener);
      opener.remove();
    });

    test('confirm resolves false from Cancel and from Escape', async () => {
      let result = confirm({ label: 'Leave?', message: 'Unsaved changes are lost.' });
      await expect.poll(focusedHost).toBe('Cancel');
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(result).resolves.toBe(false);
      result = confirm({ label: 'Leave?', message: 'Unsaved changes are lost.' });
      await expect.element(page.getByRole('button', { name: 'OK' })).toBeVisible();
      await expect.poll(focusedHost).toBe('Cancel');
      await userEvent.keyboard('{Escape}');
      await expect(result).resolves.toBe(false);
    });

    test('alert resolves when acknowledged', async () => {
      const result = alert({
        label: 'Upload failed',
        message: '<b>too big</b>',
        okLabel: 'Got it',
      });
      await expect.element(page.getByRole('alertdialog', { name: 'Upload failed' })).toBeVisible();
      await expect.element(page.getByText('<b>too big</b>')).toBeVisible(); // text, not markup
      await expect.poll(focusedHost).toBe('Got it');
      await userEvent.keyboard('{Enter}');
      await expect(result).resolves.toBeUndefined();
      expect(document.querySelector('body > ui-dialog')).toBeNull();
    });
  });
});
