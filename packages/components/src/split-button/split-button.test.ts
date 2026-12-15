// Browser tests for ui-split-button (TDD §11, §12, §21): the main button and the menu button
// in one unit, the menu behaviour it shares with ui-menu (MenuBase), events only on user
// action, focus return, attached corners and placement in LTR and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '../divider/define.js';
import './define.js';
import { UiMenuItem } from '../menu/menu.js';
import { UiSplitButton, splitButtonKeyboard, type MenuSelectDetail } from './split-button.js';

const tokens =
  '--ui-radius-control: 6px; --ui-border-width: 1px; --ui-control-height-md: 32px; --ui-space-inline-md: 12px';

interface Options {
  variant?: string;
  size?: string;
  disabled?: boolean;
  style?: string;
}

const save = (o: Options = {}) => html`
  <ui-split-button
    label="Save"
    menu-label="More save options"
    style=${`${tokens}; ${o.style ?? ''}`}
    variant=${o.variant ?? 'secondary'}
    size=${o.size ?? 'md'}
    ?disabled=${o.disabled}
  >
    <ui-menu-item value="draft">Save as draft</ui-menu-item>
    <ui-menu-item value="template">Save as template</ui-menu-item>
    <ui-menu-item value="archive" disabled>Archive</ui-menu-item>
    <ui-divider></ui-divider>
    <ui-menu-item value="share">
      Share
      <ui-menu-item slot="submenu" value="email">Email</ui-menu-item>
    </ui-menu-item>
  </ui-split-button>
`;

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const item = (el: HTMLElement, value: string) =>
  el.querySelector<UiMenuItem>(`ui-menu-item[value="${value}"]`)!;
const isOpen = (el: HTMLElement) => part(el, 'panel').matches(':popover-open');

async function settle(el: UiSplitButton) {
  await el.updateComplete;
  const items = [...el.querySelectorAll<UiMenuItem>('ui-menu-item')];
  await Promise.all(items.map((i) => i.updateComplete));
  await el.updateComplete;
}

async function split(template = save()) {
  const el = await fixture<UiSplitButton>(template);
  await settle(el);
  return el;
}

function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

const mainButton = () => page.getByRole('button', { name: 'Save', exact: true });
const menuButton = () => page.getByRole('button', { name: 'More save options' });

afterEach(() => vi.restoreAllMocks());

describe('ui-split-button', () => {
  describe('rendering and semantics', () => {
    test('defines ui-split-button (and the menu items) with the documented defaults', async () => {
      const el = await split();
      expect(customElements.get('ui-split-button')).toBe(UiSplitButton);
      expect(customElements.get('ui-menu-item')).toBe(UiMenuItem);
      expect(el.variant).toBe('secondary');
      expect(el.size).toBe('md');
      expect(el.disabled).toBe(false);
      expect(el.open).toBe(false);
      expect(el.placement).toBe('block-end');
      expect(el.items.map((i) => i.value)).toEqual(['draft', 'template', 'archive', 'share']);
    });

    test('renders two native buttons; no custom elements in the shadow root', async () => {
      const el = await split();
      await expect.element(mainButton()).toBeVisible();
      await expect.element(menuButton()).toBeVisible();
      const tags = [...el.shadowRoot!.querySelectorAll('*')].map((n) => n.localName);
      expect(tags.filter((t) => t.includes('-'))).toEqual([]);
      expect(part(el, 'control').localName).toBe('button');
      expect(part(el, 'trigger').localName).toBe('button');
    });

    test('the menu button is a collapsed menu button named by menu-label', async () => {
      const el = await split();
      const trigger = part(el, 'trigger');
      expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(part(el, 'panel').getAttribute('role')).toBe('menu');
      expect(part(el, 'panel').getAttribute('aria-label')).toBe('More save options');
      expect(part(el, 'icon').getAttribute('aria-hidden')).toBe('true');
    });

    test('without menu-label the menu button and menu take the main label', async () => {
      const el = await split(html`<ui-split-button label="Export"></ui-split-button>`);
      expect(part(el, 'trigger').getAttribute('aria-label')).toBe('Export');
      expect(part(el, 'panel').getAttribute('aria-label')).toBe('Export');
    });

    test('the label slot replaces the attribute and names the menu', async () => {
      const el = await split(
        html`<ui-split-button><span slot="label">Publish</span></ui-split-button>`,
      );
      await expect.element(page.getByRole('button', { name: 'Publish' }).first()).toBeVisible();
      expect(part(el, 'trigger').getAttribute('aria-label')).toBe('Publish');
    });

    test('warns without a label, not with one', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await split(html`<ui-split-button></ui-split-button>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('needs a label'));
      warn.mockClear();
      await split(html`<ui-split-button><b slot="label">Go</b></ui-split-button>`);
      expect(warn).not.toHaveBeenCalled();
    });

    test('renders the prefix part only with prefix content', async () => {
      const plain = await split();
      expect(plain.shadowRoot!.querySelector('[part="prefix"]')).toBeNull();
      const el = await split(
        html`<ui-split-button label="Save"><span slot="prefix">*</span></ui-split-button>`,
      );
      expect(part(el, 'prefix')).not.toBeNull();
    });

    test('joins the buttons: start corners on the main button, end corners on the menu button', async () => {
      const el = await split();
      const control = getComputedStyle(part(el, 'control'));
      const trigger = getComputedStyle(part(el, 'trigger'));
      expect([control.borderTopLeftRadius, control.borderTopRightRadius]).toEqual(['6px', '0px']);
      expect([trigger.borderTopLeftRadius, trigger.borderTopRightRadius]).toEqual(['0px', '6px']);
      const a = part(el, 'control').getBoundingClientRect();
      const b = part(el, 'trigger').getBoundingClientRect();
      expect(Math.round(b.left - a.right)).toBe(-1); // borders overlap
      expect(Math.round(a.height)).toBe(Math.round(b.height));
    });

    test('mirrors the corners in RTL and keeps a hairline gap for filled variants', async () => {
      const container = await fixture<HTMLDivElement>(
        html`<div dir="rtl">${save({ variant: 'primary' })}</div>`,
      );
      const el = container.querySelector('ui-split-button')!;
      await settle(el);
      const control = getComputedStyle(part(el, 'control'));
      expect([control.borderTopLeftRadius, control.borderTopRightRadius]).toEqual(['0px', '6px']);
      const a = part(el, 'control').getBoundingClientRect();
      const b = part(el, 'trigger').getBoundingClientRect();
      expect(b.right).toBeLessThanOrEqual(a.left); // the menu button is on the left
      expect(Math.round(a.left - b.right)).toBe(1);
    });

    test('size sets the height of both buttons', async () => {
      const el = await split(save({ size: 'lg', style: '--ui-control-height-lg: 40px' }));
      expect(Math.round(part(el, 'control').getBoundingClientRect().height)).toBe(40);
      expect(Math.round(part(el, 'trigger').getBoundingClientRect().height)).toBe(40);
    });
  });

  describe('main action', () => {
    test('a click on the main button fires ui-activate and does not open the menu', async () => {
      const el = await split();
      const onActivate = vi.fn();
      const onOpen = vi.fn();
      el.addEventListener('ui-activate', onActivate);
      el.addEventListener('ui-open', onOpen);
      await mainButton().click();
      expect(onActivate).toHaveBeenCalledOnce();
      const event = onActivate.mock.calls[0]![0] as CustomEvent;
      expect(event.bubbles && event.composed).toBe(true);
      expect(onOpen).not.toHaveBeenCalled();
      expect(el.open).toBe(false);
    });

    test('Enter and Space on the main button fire ui-activate', async () => {
      const el = await split();
      const onActivate = vi.fn();
      el.addEventListener('ui-activate', onActivate);
      el.focus();
      expect(active()).toBe(part(el, 'control'));
      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard(' ');
      expect(onActivate).toHaveBeenCalledTimes(2);
    });

    test('ArrowDown on the main button does not open the menu', async () => {
      const el = await split();
      el.focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(el.open).toBe(false);
    });

    test('disabled disables both buttons; clicks do nothing', async () => {
      const el = await split(save({ disabled: true }));
      const onActivate = vi.fn();
      el.addEventListener('ui-activate', onActivate);
      expect((part(el, 'control') as HTMLButtonElement).disabled).toBe(true);
      expect((part(el, 'trigger') as HTMLButtonElement).disabled).toBe(true);
      part(el, 'control').click();
      part(el, 'trigger').click();
      await settle(el);
      expect(onActivate).not.toHaveBeenCalled();
      expect(el.open).toBe(false);
    });

    test('Tab goes from the main button to the menu button, then out', async () => {
      const container = await fixture<HTMLDivElement>(
        html`<div>${save()}<button>After</button></div>`,
      );
      const el = container.querySelector('ui-split-button')!;
      await settle(el);
      el.focus();
      await userEvent.tab();
      expect(active()).toBe(part(el, 'trigger'));
      await userEvent.tab();
      expect(active()).toBe(container.querySelector('button'));
    });
  });

  describe('menu', () => {
    test('a click on the menu button opens the menu, focuses the first item and fires ui-open', async () => {
      const el = await split();
      const onOpen = vi.fn();
      const onActivate = vi.fn();
      el.addEventListener('ui-open', onOpen);
      el.addEventListener('ui-activate', onActivate);
      await menuButton().click();
      await settle(el);
      expect(isOpen(el)).toBe(true);
      expect(el.matches(':state(open)')).toBe(true);
      expect(part(el, 'trigger').getAttribute('aria-expanded')).toBe('true');
      expect(active()).toBe(item(el, 'draft'));
      expect(onOpen).toHaveBeenCalledOnce();
      expect(onActivate).not.toHaveBeenCalled();
    });

    test('picking an item fires ui-select, closes the menu and returns focus to the menu button', async () => {
      const el = await split();
      const onSelect = vi.fn();
      const onClose = vi.fn();
      el.addEventListener('ui-select', onSelect);
      el.addEventListener('ui-close', onClose);
      await menuButton().click();
      await settle(el);
      await userEvent.click(item(el, 'template'));
      await settle(el);
      expect((onSelect.mock.calls[0]![0] as CustomEvent<MenuSelectDetail>).detail.value).toBe(
        'template',
      );
      expect((onClose.mock.calls[0]![0] as CustomEvent).detail.source).toBe('select');
      expect(isOpen(el)).toBe(false);
      expect(active()).toBe(part(el, 'trigger'));
      expect(part(el, 'trigger').getAttribute('aria-expanded')).toBe('false');
    });

    test('a second click on the menu button closes it', async () => {
      const el = await split();
      await menuButton().click();
      await settle(el);
      await menuButton().click();
      await settle(el);
      expect(el.open).toBe(false);
    });

    test('Escape closes the menu and returns focus to the menu button', async () => {
      const el = await split();
      await menuButton().click();
      await settle(el);
      await userEvent.keyboard('{Escape}');
      await settle(el);
      expect(isOpen(el)).toBe(false);
      expect(active()).toBe(part(el, 'trigger'));
    });

    test('ArrowUp on the menu button opens the menu at the last enabled item', async () => {
      const el = await split();
      part(el, 'trigger').focus();
      await userEvent.keyboard('{ArrowUp}');
      await settle(el);
      expect(active()).toBe(item(el, 'share'));
    });

    test('a submenu item fires ui-select from the split button', async () => {
      const el = await split();
      const onSelect = vi.fn();
      el.addEventListener('ui-select', onSelect);
      part(el, 'trigger').focus();
      await userEvent.keyboard('{ArrowUp}');
      await settle(el);
      await userEvent.keyboard('{ArrowRight}');
      await settle(el);
      await item(el, 'share').updateComplete;
      await vi.waitFor(() => expect(active()).toBe(item(el, 'email')));
      await userEvent.keyboard('{Enter}');
      expect((onSelect.mock.calls[0]![0] as CustomEvent<MenuSelectDetail>).detail.value).toBe(
        'email',
      );
      expect(el.open).toBe(false);
    });

    test('open, show() and hide() from code fire nothing and do not move focus', async () => {
      const el = await split();
      const events = vi.fn();
      for (const type of ['ui-open', 'ui-close', 'ui-select', 'ui-activate']) {
        el.addEventListener(type, events);
      }
      el.show();
      await settle(el);
      expect(isOpen(el)).toBe(true);
      expect(part(el, 'trigger').getAttribute('aria-expanded')).toBe('true');
      el.hide();
      el.open = true;
      await settle(el);
      el.open = false;
      await settle(el);
      expect(events).not.toHaveBeenCalled();
      expect(active()).toBe(document.body);
    });

    test('the menu opens below, aligned with the main button, at least as wide as the unit', async () => {
      const el = await split();
      el.show();
      await settle(el);
      const panel = part(el, 'panel').getBoundingClientRect();
      const anchor = el.shadowRoot!.querySelector('.anchor')!.getBoundingClientRect();
      expect(Math.abs(Math.round(panel.left) - Math.round(anchor.left))).toBeLessThanOrEqual(1);
      expect(Math.round(panel.top) - Math.round(anchor.bottom)).toBeLessThanOrEqual(8);
      expect(panel.top).toBeGreaterThanOrEqual(anchor.bottom);
      expect(panel.width).toBeGreaterThanOrEqual(Math.floor(anchor.width));
    });

    test('in RTL the menu lines up with the inline-start (right) edge of the unit', async () => {
      const container = await fixture<HTMLDivElement>(
        html`<div dir="rtl" style="margin: 0 300px">${save()}</div>`,
      );
      const el = container.querySelector('ui-split-button')!;
      el.style.setProperty('--ui-menu-min-width', '14rem');
      await settle(el);
      el.show();
      await settle(el);
      const panel = part(el, 'panel').getBoundingClientRect();
      const anchor = el.shadowRoot!.querySelector('.anchor')!.getBoundingClientRect();
      expect(panel.width).toBeGreaterThan(anchor.width);
      expect(Math.abs(Math.round(panel.right) - Math.round(anchor.right))).toBeLessThanOrEqual(1);
      expect(Math.abs(Math.round(panel.top) - Math.round(anchor.bottom))).toBeLessThanOrEqual(8);
    });
  });

  describe('keyboard', () => {
    test('follows splitButtonKeyboard', async () => {
      const el = await split();
      await testKeyboardMap(el, splitButtonKeyboard, {
        events: ['ui-select', 'ui-activate'],
        setup: async ({ action }) => {
          el.hide();
          for (const i of el.querySelectorAll('ui-menu-item')) i.open = false;
          await settle(el);
          if (action.startsWith('On the main button')) {
            el.focus();
            return;
          }
          part(el, 'trigger').focus();
          if (action.startsWith('On the trigger')) return;
          await userEvent.keyboard('{ArrowDown}');
          await settle(el);
          if (action.startsWith('In a submenu') || action.startsWith('Close the submenu')) {
            item(el, 'share').focus();
            await userEvent.keyboard('{ArrowRight}');
            await settle(el);
            await vi.waitFor(() => expect(active()).toBe(item(el, 'email')));
          } else if (action.startsWith('On an item with a submenu')) {
            item(el, 'share').focus();
          }
        },
        expect: {
          ArrowRight: () => expect(active()).toBe(item(el, 'email')),
          ArrowLeft: () => expect(active()).toBe(item(el, 'share')),
          Escape: () => expect(active()).toBe(item(el, 'share')),
          Tab: () => expect(el.open).toBe(false),
          a: () => expect(active()).toBe(item(el, 'draft')),
          Home: () => expect(active()).toBe(item(el, 'draft')),
          End: () => expect(active()).toBe(item(el, 'share')),
        },
      });
    });
  });

  describe('lifecycle', () => {
    test('removes its listeners when disconnected', async () => {
      const el = await split();
      const remove = vi.spyOn(el, 'removeEventListener');
      el.remove();
      expect(remove.mock.calls.map(([type]) => type)).toEqual(
        expect.arrayContaining(['keydown', 'pointerdown', 'pointerover', 'click']),
      );
    });
  });
});
