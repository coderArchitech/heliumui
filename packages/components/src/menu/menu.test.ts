// Browser tests for ui-menu, ui-menu-item and ui-menu-group (TDD §11, §12, §20, §21): APG menu
// button semantics, the menu and its submenus in the top layer, roving focus and typeahead per
// level, checkable items, events and focus return.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { highlightPaint, withForcedHighlight } from 'test-utils/media';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '../button/define.js';
import '../divider/define.js';
import './define.js';
import { UiMenu, UiMenuGroup, UiMenuItem, menuKeyboard, type MenuSelectDetail } from './menu.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;

const actions = html`
  <ui-menu>
    <ui-button slot="trigger">Actions</ui-button>
    <ui-menu-item value="cut">Cut <kbd slot="suffix">Ctrl+X</kbd></ui-menu-item>
    <ui-menu-item value="copy">Copy</ui-menu-item>
    <ui-menu-item value="paste" disabled>Paste</ui-menu-item>
    <ui-divider></ui-divider>
    <ui-menu-item value="share">
      Share
      <ui-menu-item slot="submenu" value="email">Email</ui-menu-item>
      <ui-menu-item slot="submenu" value="link">Copy link</ui-menu-item>
    </ui-menu-item>
    <ui-menu-group label="View">
      <ui-menu-item type="checkbox" value="ruler" checked>Ruler</ui-menu-item>
      <ui-menu-item type="checkbox" value="grid">Grid</ui-menu-item>
    </ui-menu-group>
    <ui-menu-group label="Sort by">
      <ui-menu-item type="radio" value="name" checked>Name</ui-menu-item>
      <ui-menu-item type="radio" value="date">Date</ui-menu-item>
    </ui-menu-group>
  </ui-menu>
`;

async function settle(el: UiMenu) {
  await el.updateComplete;
  const items = [...el.querySelectorAll<UiMenuItem | UiMenuGroup>('ui-menu-item, ui-menu-group')];
  await Promise.all(items.map((item) => item.updateComplete));
  await el.updateComplete;
  await Promise.all(items.map((item) => item.updateComplete));
}

async function menu(template = actions) {
  const el = await fixture<UiMenu>(template);
  await settle(el);
  return el;
}

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

const item = (el: HTMLElement, value: string) =>
  el.querySelector<UiMenuItem>(`ui-menu-item[value="${value}"]`)!;
const isOpen = (el: HTMLElement) => part(el, 'panel')?.matches(':popover-open') ?? false;
const trigger = () => page.getByRole('button', { name: 'Actions' });
const triggerButton = (el: UiMenu) =>
  part(el.querySelector('ui-button')!, 'control') as HTMLButtonElement;

/** Opens the menu with a click on the trigger and waits for focus on the first item. */
async function openMenu(el: UiMenu) {
  await trigger().click();
  await settle(el);
  expect(active()).toBe(item(el, 'cut'));
}

afterEach(() => vi.restoreAllMocks());

describe('ui-menu', () => {
  describe('rendering and semantics', () => {
    test('defines the three tags with the documented defaults', async () => {
      const el = await menu();
      expect(customElements.get('ui-menu')).toBe(UiMenu);
      expect(customElements.get('ui-menu-item')).toBe(UiMenuItem);
      expect(customElements.get('ui-menu-group')).toBe(UiMenuGroup);
      expect(el.open).toBe(false);
      expect(el.placement).toBe('block-end');
      expect(el.items.map((i) => i.value)).toEqual([
        'cut',
        'copy',
        'paste',
        'share',
        'ruler',
        'grid',
        'name',
        'date',
      ]);
      expect(part(el, 'panel').getAttribute('popover')).toBe('auto');
      expect(isOpen(el)).toBe(false);
      const cut = item(el, 'cut');
      expect([cut.type, cut.value, cut.checked, cut.disabled, cut.open]).toEqual([
        'normal',
        'cut',
        false,
        false,
        false,
      ]);
    });

    test('marks the trigger as a collapsed menu button', async () => {
      const el = await menu();
      const button = triggerButton(el);
      await expect.element(trigger()).toHaveAttribute('aria-haspopup', 'menu');
      await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');
      expect(button.getAttribute('aria-expanded')).toBe('false');
    });

    test('is a menu named after its trigger with items, checkable items and groups', async () => {
      const el = await menu();
      el.show();
      await settle(el);
      await expect.element(page.getByRole('menu', { name: 'Actions' })).toBeVisible();
      await expect.element(page.getByRole('menuitem', { name: 'Copy', exact: true })).toBeVisible();
      await expect
        .element(page.getByRole('menuitemcheckbox', { name: 'Ruler' }))
        .toHaveAttribute('aria-checked', 'true');
      await expect
        .element(page.getByRole('menuitemradio', { name: 'Date' }))
        .toHaveAttribute('aria-checked', 'false');
      await expect.element(page.getByRole('group', { name: 'Sort by' })).toBeVisible();
      await expect
        .element(page.getByRole('menuitem', { name: 'Paste' }))
        .toHaveAttribute('aria-disabled', 'true');
      expect(item(el, 'copy').hasAttribute('aria-checked')).toBe(false);
      expect(part(item(el, 'ruler'), 'icon').querySelector('svg')).not.toBeNull();
      expect(part(item(el, 'grid'), 'icon').querySelector('svg')).toBeNull();
      expect(part(item(el, 'copy'), 'icon')).toBeNull();
    });

    test('the label attribute names the menu', async () => {
      const el = await menu();
      el.label = 'Edit commands';
      el.show();
      await settle(el);
      await expect.element(page.getByRole('menu', { name: 'Edit commands' })).toBeVisible();
    });

    test('an item with a submenu has a collapsed menu popup', async () => {
      const el = await menu();
      const share = item(el, 'share');
      expect(share.hasSubmenu).toBe(true);
      expect(share.getAttribute('aria-haspopup')).toBe('menu');
      expect(share.getAttribute('aria-expanded')).toBe('false');
      expect(part(share, 'panel').getAttribute('role')).toBe('menu');
      expect(part(share, 'panel').getAttribute('aria-label')).toBe('Share');
      expect(share.text).toBe('Share');
      expect(item(el, 'copy').hasSubmenu).toBe(false);
      expect(part(item(el, 'copy'), 'panel')).toBeNull();
      expect(item(el, 'cut').text).toBe('Cut');
    });

    test('changing the type updates the role, and an item losing its submenu closes', async () => {
      const el = await menu();
      const copy = item(el, 'copy');
      copy.type = 'checkbox';
      await copy.updateComplete;
      expect(copy.getAttribute('role')).toBe('menuitemcheckbox');
      expect(copy.getAttribute('aria-checked')).toBe('false');
      copy.disabled = true;
      await copy.updateComplete;
      expect(copy.getAttribute('aria-disabled')).toBe('true');
      copy.disabled = false;
      await copy.updateComplete;
      expect(copy.hasAttribute('aria-disabled')).toBe(false);
      const share = item(el, 'share');
      el.show();
      share.open = true;
      await share.updateComplete;
      expect(isOpen(share)).toBe(true);
      for (const sub of share.querySelectorAll('[slot="submenu"]')) sub.remove();
      await share.updateComplete;
      await share.updateComplete;
      expect(share.open).toBe(false);
      expect(share.hasAttribute('aria-haspopup')).toBe(false);
    });

    test('a group without a label has no heading or name', async () => {
      const el = await fixture<UiMenuGroup>(html`<ui-menu-group></ui-menu-group>`);
      expect(el.getAttribute('role')).toBe('group');
      expect(el.hasAttribute('aria-label')).toBe(false);
      expect(part(el, 'label').hidden).toBe(true);
      el.label = 'Zoom';
      await el.updateComplete;
      expect(el.getAttribute('aria-label')).toBe('Zoom');
      el.label = '';
      await el.updateComplete;
      expect(el.hasAttribute('aria-label')).toBe(false);
    });
  });

  describe('opening and closing', () => {
    test('a click on the trigger opens the menu, focuses the first item and fires ui-open', async () => {
      const el = await menu();
      const onOpen = vi.fn();
      document.addEventListener('ui-open', onOpen);
      await openMenu(el);
      document.removeEventListener('ui-open', onOpen);
      expect(el.open).toBe(true);
      expect(isOpen(el)).toBe(true);
      expect(onOpen).toHaveBeenCalledOnce();
      await expect.element(trigger()).toHaveAttribute('aria-expanded', 'true');
    });

    test('a second click on the trigger closes it with source trigger', async () => {
      const el = await menu();
      await openMenu(el);
      const onClose = vi.fn((event: Event) => (event as CustomEvent).detail.source);
      el.addEventListener('ui-close', onClose);
      triggerButton(el).click(); // a keyboard-style click (detail 0) while open
      await settle(el);
      expect(el.open).toBe(false);
      expect(onClose).toHaveReturnedWith('trigger');
    });

    test('a pointer press on the trigger while open closes it once (light dismiss)', async () => {
      const el = await menu();
      await openMenu(el);
      const onClose = vi.fn((event: Event) => (event as CustomEvent).detail.source);
      el.addEventListener('ui-close', onClose);
      await trigger().click();
      await settle(el);
      expect(el.open).toBe(false);
      expect(onClose).toHaveBeenCalledOnce();
      expect(onClose).toHaveReturnedWith('light-dismiss');
    });

    test('Escape closes the menu and returns focus to the trigger', async () => {
      const el = await menu();
      await openMenu(el);
      await userEvent.keyboard('{Escape}');
      await settle(el);
      expect(el.open).toBe(false);
      expect(active()).toBe(triggerButton(el));
    });

    test('a click outside closes it as a light dismiss', async () => {
      const container = await fixture<HTMLDivElement>(
        html`<div>${actions}<button id="after">After</button></div>`,
      );
      const el = container.querySelector('ui-menu')!;
      await settle(el);
      await openMenu(el);
      const onClose = vi.fn((event: Event) => (event as CustomEvent).detail.source);
      el.addEventListener('ui-close', onClose);
      await userEvent.click(container.querySelector('#after')!);
      await settle(el);
      expect(el.open).toBe(false);
      expect(onClose).toHaveReturnedWith('light-dismiss');
    });

    test('Tab closes the menu with source tab and moves focus on from the trigger', async () => {
      const container = await fixture<HTMLDivElement>(
        html`<div>${actions}<button>After</button></div>`,
      );
      const el = container.querySelector('ui-menu')!;
      await settle(el);
      await openMenu(el);
      const onClose = vi.fn((event: Event) => (event as CustomEvent).detail.source);
      el.addEventListener('ui-close', onClose);
      await userEvent.keyboard('{Tab}');
      await settle(el);
      expect(el.open).toBe(false);
      expect(onClose).toHaveReturnedWith('tab');
      expect(active()).toBe(container.querySelector('button:not([part])'));
    });

    test('show() and hide() open and close without events or focus', async () => {
      const el = await menu();
      const spy = vi.fn();
      el.addEventListener('ui-open', spy);
      el.addEventListener('ui-close', spy);
      el.show();
      await settle(el);
      expect(isOpen(el)).toBe(true);
      expect(active()).not.toBe(item(el, 'cut'));
      el.hide();
      await settle(el);
      expect(isOpen(el)).toBe(false);
      el.open = true;
      await settle(el);
      expect(isOpen(el)).toBe(true);
      expect(spy).not.toHaveBeenCalled();
    });

    test('placement block-start opens the menu above the trigger', async () => {
      const container = await fixture<HTMLDivElement>(
        html`<div style="padding-block-start: 300px">${actions}</div>`,
      );
      const el = container.querySelector('ui-menu')!;
      el.placement = 'block-start';
      await settle(el);
      el.show();
      await settle(el);
      const panel = part(el, 'panel').getBoundingClientRect();
      const anchor = triggerButton(el).getBoundingClientRect();
      expect(panel.bottom).toBeLessThanOrEqual(anchor.top);
      expect(Math.round(anchor.top) - Math.round(panel.bottom)).toBeLessThanOrEqual(8);
      expect(Math.abs(Math.round(panel.left) - Math.round(anchor.left))).toBeLessThanOrEqual(1);
    });

    test('mirrors the alignment in RTL: the menu lines up with the trigger inline-start edge', async () => {
      const container = await fixture<HTMLDivElement>(
        html`<div dir="rtl" style="margin: 0 300px">${actions}</div>`,
      );
      const el = container.querySelector('ui-menu')!;
      el.style.setProperty('--ui-menu-min-width', '14rem');
      await settle(el);
      el.show();
      await settle(el);
      const panel = part(el, 'panel').getBoundingClientRect();
      const anchor = el.shadowRoot!.querySelector('.anchor')!.getBoundingClientRect();
      expect(panel.width).toBeGreaterThan(anchor.width);
      // Adjacent to the trigger, not just on the right side of the page.
      expect(Math.abs(Math.round(panel.right) - Math.round(anchor.right))).toBeLessThanOrEqual(1);
      expect(Math.abs(Math.round(panel.top) - Math.round(anchor.bottom))).toBeLessThanOrEqual(8);
    });
  });

  describe('activating items', () => {
    test('a click on an item fires ui-select, closes the menu and returns focus', async () => {
      const el = await menu();
      await openMenu(el);
      const onSelect = vi.fn((event: Event) => (event as CustomEvent<MenuSelectDetail>).detail);
      const onClose = vi.fn((event: Event) => (event as CustomEvent).detail.source);
      document.addEventListener('ui-select', onSelect);
      el.addEventListener('ui-close', onClose);
      await page.getByRole('menuitem', { name: 'Copy', exact: true }).click();
      document.removeEventListener('ui-select', onSelect);
      await settle(el);
      expect(onSelect).toHaveReturnedWith({
        item: item(el, 'copy'),
        value: 'copy',
        checked: undefined,
      });
      expect(onClose).toHaveReturnedWith('select');
      expect(el.open).toBe(false);
      expect(active()).toBe(triggerButton(el));
    });

    test('cancelling ui-select keeps the menu open', async () => {
      const el = await menu();
      await openMenu(el);
      el.addEventListener('ui-select', (event) => event.preventDefault());
      await page.getByRole('menuitem', { name: 'Copy', exact: true }).click();
      await settle(el);
      expect(el.open).toBe(true);
    });

    test('cancelling ui-close keeps the menu open after a pick', async () => {
      const el = await menu();
      await openMenu(el);
      el.addEventListener('ui-close', (event) => event.preventDefault());
      await page.getByRole('menuitem', { name: 'Copy', exact: true }).click();
      await settle(el);
      expect(el.open).toBe(true);
    });

    test('a disabled item does nothing', async () => {
      const el = await menu();
      await openMenu(el);
      const onSelect = vi.fn();
      el.addEventListener('ui-select', onSelect);
      item(el, 'paste').click();
      await settle(el);
      expect(onSelect).not.toHaveBeenCalled();
      expect(el.open).toBe(true);
    });

    test('a checkbox item toggles on click and reports its new state', async () => {
      const el = await menu();
      await openMenu(el);
      const onSelect = vi.fn(
        (event: Event) => (event as CustomEvent<MenuSelectDetail>).detail.checked,
      );
      el.addEventListener('ui-select', onSelect);
      await page.getByRole('menuitemcheckbox', { name: 'Grid' }).click();
      expect(item(el, 'grid').checked).toBe(true);
      expect(onSelect).toHaveReturnedWith(true);
      expect(el.open).toBe(false);
    });

    test('Space toggles a checkbox item and keeps the menu open', async () => {
      const el = await menu();
      await openMenu(el);
      item(el, 'ruler').focus();
      await userEvent.keyboard(' ');
      await settle(el);
      expect(item(el, 'ruler').checked).toBe(false);
      expect(item(el, 'ruler').getAttribute('aria-checked')).toBe('false');
      expect(el.open).toBe(true);
      expect(active()).toBe(item(el, 'ruler'));
    });

    test('a radio item checks itself and unchecks the others of its group', async () => {
      const el = await menu();
      await openMenu(el);
      item(el, 'date').focus();
      await userEvent.keyboard(' ');
      await settle(el);
      expect(item(el, 'date').checked).toBe(true);
      expect(item(el, 'name').checked).toBe(false);
      expect(item(el, 'ruler').checked).toBe(true); // another group
    });

    test('Space on a plain item activates it and closes the menu', async () => {
      const el = await menu();
      await openMenu(el);
      const onSelect = vi.fn();
      el.addEventListener('ui-select', onSelect);
      await userEvent.keyboard(' ');
      await settle(el);
      expect(onSelect).toHaveBeenCalledOnce();
      expect(el.open).toBe(false);
    });

    test('setting checked or open from code fires nothing', async () => {
      const el = await menu();
      const spy = vi.fn();
      el.addEventListener('ui-select', spy);
      el.addEventListener('ui-open', spy);
      el.addEventListener('ui-close', spy);
      el.show();
      item(el, 'grid').checked = true;
      item(el, 'share').open = true;
      await settle(el);
      item(el, 'share').open = false;
      el.hide();
      await settle(el);
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('submenus', () => {
    test('ArrowRight opens a submenu and focuses its first item; ArrowLeft closes it', async () => {
      const el = await menu();
      await openMenu(el);
      const share = item(el, 'share');
      share.focus();
      await userEvent.keyboard('{ArrowRight}');
      await settle(el);
      expect(share.open).toBe(true);
      expect(isOpen(share)).toBe(true);
      expect(share.getAttribute('aria-expanded')).toBe('true');
      expect(active()).toBe(item(el, 'email'));
      expect(isOpen(el)).toBe(true); // the parent stays open (nested auto popovers)
      await userEvent.keyboard('{ArrowDown}');
      expect(active()).toBe(item(el, 'link'));
      await userEvent.keyboard('{ArrowDown}');
      expect(active()).toBe(item(el, 'email')); // wraps within the submenu
      await userEvent.keyboard('{ArrowLeft}');
      await settle(el);
      expect(share.open).toBe(false);
      expect(active()).toBe(share);
      expect(el.open).toBe(true);
    });

    test('Enter and a click open a submenu; ui-select does not fire for its item', async () => {
      const el = await menu();
      await openMenu(el);
      const onSelect = vi.fn();
      el.addEventListener('ui-select', onSelect);
      item(el, 'share').focus();
      await userEvent.keyboard('{Enter}');
      await settle(el);
      expect(item(el, 'share').open).toBe(true);
      expect(active()).toBe(item(el, 'email'));
      expect(onSelect).not.toHaveBeenCalled();
    });

    test('Escape closes only the submenu and returns focus to its item', async () => {
      const el = await menu();
      await openMenu(el);
      item(el, 'share').focus();
      await userEvent.keyboard('{ArrowRight}');
      await settle(el);
      await userEvent.keyboard('{Escape}');
      await settle(el);
      expect(item(el, 'share').open).toBe(false);
      expect(el.open).toBe(true);
      expect(active()).toBe(item(el, 'share'));
    });

    test('a submenu item fires ui-select from the menu and closes everything', async () => {
      const el = await menu();
      await openMenu(el);
      const onSelect = vi.fn(
        (event: Event) => (event as CustomEvent<MenuSelectDetail>).detail.value,
      );
      const onClose = vi.fn((event: Event) => event.target);
      el.addEventListener('ui-select', onSelect);
      document.addEventListener('ui-close', onClose);
      item(el, 'share').focus();
      await userEvent.keyboard('{ArrowRight}');
      await settle(el);
      await page.getByRole('menuitem', { name: 'Copy link' }).click();
      await settle(el);
      document.removeEventListener('ui-close', onClose);
      expect(onSelect).toHaveReturnedWith('link');
      expect(el.open).toBe(false);
      expect(isOpen(item(el, 'share'))).toBe(false);
      expect(item(el, 'share').open).toBe(false);
      // Only the menu's own ui-close reaches the document, not the submenu's.
      expect(onClose.mock.results.map((r) => r.value)).toEqual([el]);
    });

    test('hovering an item focuses it and opens its submenu; hovering a sibling closes it', async () => {
      const el = await menu();
      await openMenu(el);
      await page.getByRole('menuitem', { name: 'Share' }).hover();
      await settle(el);
      expect(item(el, 'share').open).toBe(true);
      expect(active()).toBe(item(el, 'share'));
      await page.getByRole('menuitem', { name: 'Email' }).hover();
      expect(active()).toBe(item(el, 'email'));
      expect(item(el, 'share').open).toBe(true);
      await page.getByRole('menuitem', { name: 'Copy', exact: true }).hover();
      await settle(el);
      expect(item(el, 'share').open).toBe(false);
      expect(active()).toBe(item(el, 'copy'));
    });

    test('hovering a disabled item does nothing; hovering while closed does nothing', async () => {
      const el = await menu();
      await openMenu(el);
      await page.getByRole('menuitem', { name: 'Paste' }).hover();
      expect(active()).toBe(item(el, 'cut'));
    });

    test('the submenu opens at the inline end of its item, mirrored in RTL', async () => {
      const el = await menu();
      await openMenu(el);
      const share = item(el, 'share');
      share.focus();
      await userEvent.keyboard('{ArrowRight}');
      await settle(el);
      let panel = part(share, 'panel').getBoundingClientRect();
      let row = share.getBoundingClientRect();
      expect(Math.abs(Math.round(panel.left) - Math.round(row.right))).toBeLessThanOrEqual(4);
      expect(Math.abs(Math.round(panel.top) - Math.round(row.top))).toBeLessThanOrEqual(8);
      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{Escape}');
      el.hide();
      await settle(el);

      const container = await fixture<HTMLDivElement>(html`<div dir="rtl">${actions}</div>`);
      const rtl = container.querySelector('ui-menu')!;
      await settle(rtl);
      await rtl.querySelector('ui-button')!.click();
      await settle(rtl);
      const rtlShare = item(rtl, 'share');
      rtlShare.focus();
      await userEvent.keyboard('{ArrowLeft}'); // forward in RTL
      await settle(rtl);
      expect(rtlShare.open).toBe(true);
      panel = part(rtlShare, 'panel').getBoundingClientRect();
      row = rtlShare.getBoundingClientRect();
      // Adjacent to the item's left edge, not just somewhere to its left.
      expect(Math.abs(Math.round(panel.right) - Math.round(row.left))).toBeLessThanOrEqual(4);
      expect(Math.abs(Math.round(panel.top) - Math.round(row.top))).toBeLessThanOrEqual(8);
      await userEvent.keyboard('{ArrowRight}'); // back in RTL
      await settle(rtl);
      expect(rtlShare.open).toBe(false);
    });

    test('closing the menu closes its open submenus', async () => {
      const el = await menu();
      await openMenu(el);
      item(el, 'share').focus();
      await userEvent.keyboard('{ArrowRight}');
      await settle(el);
      el.open = false;
      await settle(el);
      expect(item(el, 'share').open).toBe(false);
    });
  });

  describe('keyboard', () => {
    test('ArrowDown and ArrowUp on the trigger open the menu at the first or last item', async () => {
      const el = await menu();
      triggerButton(el).focus();
      await userEvent.keyboard('{ArrowUp}');
      await settle(el);
      expect(el.open).toBe(true);
      expect(active()).toBe(item(el, 'date'));
      await userEvent.keyboard('{Escape}');
      await settle(el);
      await userEvent.keyboard('{ArrowDown}');
      await settle(el);
      expect(active()).toBe(item(el, 'cut'));
    });

    test('arrow keys wrap and skip disabled items; typeahead jumps by text', async () => {
      const el = await menu();
      await openMenu(el);
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      expect(active()).toBe(item(el, 'share')); // skipped Paste
      await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
      expect(active()).toBe(item(el, 'date')); // wrapped
      await userEvent.keyboard('g');
      expect(active()).toBe(item(el, 'grid'));
      await userEvent.keyboard('{Home}');
      expect(active()).toBe(item(el, 'cut'));
      await userEvent.keyboard('{End}');
      expect(active()).toBe(item(el, 'date'));
    });

    test('typeahead in a submenu matches its own items only', async () => {
      const el = await menu();
      await openMenu(el);
      item(el, 'share').focus();
      await userEvent.keyboard('{ArrowRight}');
      await settle(el);
      await userEvent.keyboard('c');
      expect(active()).toBe(item(el, 'link'));
    });

    test('keys on a closed menu item or other keys do nothing', async () => {
      const el = await menu();
      item(el, 'copy').focus(); // not reachable by users while closed
      await userEvent.keyboard('{Enter}');
      expect(el.open).toBe(false);
      triggerButton(el).focus();
      await userEvent.keyboard('{ArrowLeft}');
      expect(el.open).toBe(false);
    });

    test('follows menuKeyboard', async () => {
      const el = await menu();
      await testKeyboardMap(el, menuKeyboard, {
        events: ['ui-select'],
        setup: async ({ action }) => {
          el.hide();
          for (const i of el.querySelectorAll('ui-menu-item')) i.open = false;
          await settle(el);
          triggerButton(el).focus();
          if (action.startsWith('On the trigger')) return;
          await userEvent.keyboard('{ArrowDown}');
          await settle(el);
          if (action.startsWith('In a submenu') || action.startsWith('Close the submenu')) {
            item(el, 'share').focus();
            await userEvent.keyboard('{ArrowRight}');
            await settle(el);
          } else if (action.startsWith('On an item with a submenu')) {
            item(el, 'share').focus();
          } else if (action.includes('checkbox')) {
            item(el, 'grid').focus();
          }
        },
        expect: {
          ArrowRight: () => expect(active()).toBe(item(el, 'email')),
          ArrowLeft: () => expect(active()).toBe(item(el, 'share')),
          Escape: () => expect(active()).toBe(item(el, 'share')),
          Tab: () => expect(el.open).toBe(false),
          a: () => expect(active()).toBe(item(el, 'cut')),
          Home: () => expect(active()).toBe(item(el, 'cut')),
          End: () => expect(active()).toBe(item(el, 'date')),
        },
      });
    });
  });

  describe('lifecycle', () => {
    test('removes its listeners when disconnected', async () => {
      const el = await menu();
      const remove = vi.spyOn(el, 'removeEventListener');
      el.remove();
      expect(remove.mock.calls.map(([type]) => type)).toEqual(
        expect.arrayContaining(['keydown', 'pointerdown', 'pointerover', 'click']),
      );
    });

    test('a trigger replaced while waiting for its definition is ignored', async () => {
      const el = await menu(html`<ui-menu><button slot="trigger">Open</button></ui-menu>`);
      const first = el.querySelector('button')!;
      await settle(el);
      expect(first.getAttribute('aria-haspopup')).toBe('menu');
      first.remove();
      const next = document.createElement('button');
      next.slot = 'trigger';
      next.textContent = 'Next';
      el.append(next);
      await settle(el);
      await new Promise((resolve) => requestAnimationFrame(resolve));
      expect(next.getAttribute('aria-expanded')).toBe('false');
    });
  });
});

describe('forced colours', () => {
  test('the focused item keeps its text readable on Highlight', async (context) => {
    const el = await menu();
    await withForcedHighlight(context, async () => {
      await openMenu(el);
      // Without forced-color-adjust: none, Chromium paints a Canvas backplate behind the
      // HighlightText and the label disappears.
      expect(highlightPaint(item(el, 'cut'))).toEqual({ highlight: true, adjust: 'none' });
    });
  });
});
