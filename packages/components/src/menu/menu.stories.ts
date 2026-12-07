// Storybook stories for ui-menu, ui-menu-item and ui-menu-group (TDD §22). Args, controls and
// API tables come from the Custom Elements Manifest. Each story is also an axe test and a
// visual baseline; stories that show the open menu open it in `play`, so axe checks it too.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import '../divider/define.js';
import '../icon/define.js';
import './define.js';
import type { UiMenu, UiMenuItem } from './menu.js';

const { args, argTypes, template } = getStorybookHelpers('ui-menu');

const items = html`
  <ui-menu-item value="rename">Rename</ui-menu-item>
  <ui-menu-item value="duplicate">Duplicate</ui-menu-item>
  <ui-menu-item value="archive">Archive</ui-menu-item>
  <ui-menu-item value="delete" disabled>Delete</ui-menu-item>
`;

const meta: Meta = {
  title: 'Overlays/Menu',
  component: 'ui-menu',
  args,
  argTypes,
  render: (a) => template(a, html`<ui-button slot="trigger">Actions</ui-button>${items}`),
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement, index = 0) => root.querySelectorAll<UiMenu>('ui-menu')[index]!;
const panel = (el: HTMLElement) => el.shadowRoot!.querySelector<HTMLElement>('[part="panel"]')!;
const trigger = (el: UiMenu) =>
  el.querySelector('[slot="trigger"]')!.shadowRoot!.querySelector('button')!;
const item = (el: UiMenu, value: string) =>
  el.querySelector<UiMenuItem>(`ui-menu-item[value="${value}"]`)!;

/** Playground: change the controls; click the trigger to open the menu. */
export const Default: Story = {};

/** Open: the menu in the top layer below the trigger, focus on the first item. */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(trigger(el));
    await expect(panel(el).matches(':popover-open')).toBe(true);
    await expect(trigger(el)).toHaveAttribute('aria-expanded', 'true');
    await expect(item(el, 'rename')).toHaveFocus();
  },
};

/** Icons in `prefix`, shortcuts in `suffix`, and a `ui-divider` between sets of items. */
export const WithIconsAndShortcuts: Story = {
  render: () => html`
    <ui-menu>
      <ui-button slot="trigger">File</ui-button>
      <ui-menu-item value="edit">
        <ui-icon slot="prefix" name="edit"></ui-icon>
        Edit
        <kbd slot="suffix">E</kbd>
      </ui-menu-item>
      <ui-menu-item value="copy">
        <ui-icon slot="prefix" name="copy"></ui-icon>
        Duplicate
        <kbd slot="suffix">Ctrl+D</kbd>
      </ui-menu-item>
      <ui-menu-item value="download">
        <ui-icon slot="prefix" name="download"></ui-icon>
        Download
      </ui-menu-item>
      <ui-divider></ui-divider>
      <ui-menu-item value="delete">
        <ui-icon slot="prefix" name="trash"></ui-icon>
        Delete
        <kbd slot="suffix">Del</kbd>
      </ui-menu-item>
    </ui-menu>
  `,
  play: async ({ canvasElement }) => {
    await userEvent.click(trigger(host(canvasElement)));
  },
};

/** Checkbox items toggle; radio items in a `ui-menu-group` are one set. Space keeps the menu open. */
export const CheckableItemsAndGroups: Story = {
  args: { onSelect: fn() },
  render: ({ onSelect }) => html`
    <ui-menu @ui-select=${onSelect as () => void}>
      <ui-button slot="trigger">View</ui-button>
      <ui-menu-group label="Show">
        <ui-menu-item type="checkbox" value="ruler" checked>Ruler</ui-menu-item>
        <ui-menu-item type="checkbox" value="grid">Grid</ui-menu-item>
      </ui-menu-group>
      <ui-menu-group label="Sort by">
        <ui-menu-item type="radio" value="name" checked>Name</ui-menu-item>
        <ui-menu-item type="radio" value="date">Date modified</ui-menu-item>
        <ui-menu-item type="radio" value="size">Size</ui-menu-item>
      </ui-menu-group>
    </ui-menu>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(trigger(el));
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard(' ');
    await expect(item(el, 'grid')).toHaveAttribute('aria-checked', 'true');
    await expect(args.onSelect).toHaveBeenCalledOnce();
    await expect(el.open).toBe(true);
    item(el, 'date').focus();
    await userEvent.keyboard(' ');
    await expect(item(el, 'name')).toHaveAttribute('aria-checked', 'false');
    await expect(item(el, 'date')).toHaveAttribute('aria-checked', 'true');
  },
};

/** An item with items in its `submenu` slot opens a submenu: ArrowRight, Enter, a click or hover. */
export const Submenus: Story = {
  render: () => html`
    <ui-menu>
      <ui-button slot="trigger">File</ui-button>
      <ui-menu-item value="new">New</ui-menu-item>
      <ui-menu-item value="open">Open…</ui-menu-item>
      <ui-menu-item>
        Share
        <ui-menu-item slot="submenu" value="email">Email</ui-menu-item>
        <ui-menu-item slot="submenu" value="link">Copy link</ui-menu-item>
        <ui-menu-item slot="submenu">
          Export
          <ui-menu-item slot="submenu" value="pdf">PDF</ui-menu-item>
          <ui-menu-item slot="submenu" value="csv">CSV</ui-menu-item>
        </ui-menu-item>
      </ui-menu-item>
      <ui-menu-item value="close">Close</ui-menu-item>
    </ui-menu>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(trigger(el));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}');
    await expect(item(el, 'email')).toHaveFocus();
    await expect(panel(el).matches(':popover-open')).toBe(true);
  },
};

/** `placement="block-start"` opens the menu above the trigger. */
export const PlacementBlockStart: Story = {
  render: () => html`
    <div style="padding-block-start: 12rem">
      <ui-menu placement="block-start">
        <ui-button slot="trigger">More</ui-button>
        ${items}
      </ui-menu>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(trigger(el));
    await expect(panel(el).getBoundingClientRect().bottom).toBeLessThanOrEqual(
      trigger(el).getBoundingClientRect().top,
    );
  },
};

/** Arrow keys, typeahead and Enter; Escape returns focus to the trigger. Opening from code fires nothing. */
export const KeyboardInteraction: Story = {
  args: { onOpen: fn(), onClose: fn(), onSelect: fn() },
  render: ({ onOpen, onClose, onSelect }) => html`
    <ui-menu
      @ui-open=${onOpen as () => void}
      @ui-close=${onClose as () => void}
      @ui-select=${onSelect as () => void}
    >
      <ui-button slot="trigger">Actions</ui-button>
      ${items}
    </ui-menu>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    trigger(el).focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await expect(item(el, 'rename')).toHaveFocus();
    await userEvent.keyboard('a');
    await expect(item(el, 'archive')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onSelect).toHaveBeenCalledOnce();
    await expect(el.open).toBe(false);
    await expect(el.querySelector('[slot="trigger"]')).toHaveFocus();
    el.show(); // from code: no event
    el.hide();
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

/** Right to left: the menu lines up with the trigger's right edge; submenus open to the left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <div style="padding-inline: 16rem">
      <ui-menu>
        <ui-button slot="trigger">ملف</ui-button>
        <ui-menu-item value="new">جديد</ui-menu-item>
        <ui-menu-item>
          مشاركة
          <ui-menu-item slot="submenu" value="email">البريد الإلكتروني</ui-menu-item>
          <ui-menu-item slot="submenu" value="link">نسخ الرابط</ui-menu-item>
        </ui-menu-item>
      </ui-menu>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(trigger(el));
    await userEvent.keyboard('{ArrowDown}{ArrowLeft}');
    const share = el.querySelectorAll('ui-menu-item')[1] as UiMenuItem;
    await expect(share.open).toBe(true);
    await expect(panel(share).getBoundingClientRect().right).toBeLessThanOrEqual(
      share.getBoundingClientRect().left + 1,
    );
  },
};
