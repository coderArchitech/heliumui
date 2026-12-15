// Storybook stories for ui-split-button (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline; stories that
// show the open menu open it in `play`, so axe checks it too.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';
import { download } from '@heliumui/icons';

import '../divider/define.js';
import '../icon/define.js';
import { registerIcons } from '../icon/icon.js';
import './define.js';
import type { UiMenuItem } from '../menu/menu.js';
import type { UiSplitButton } from './split-button.js';

registerIcons({ download });

const { args, argTypes, template } = getStorybookHelpers('ui-split-button');

const items = html`
  <ui-menu-item value="draft">Save as draft</ui-menu-item>
  <ui-menu-item value="template">Save as template</ui-menu-item>
  <ui-menu-item value="copy">Save a copy</ui-menu-item>
`;

const meta: Meta = {
  title: 'Actions/Split button',
  component: 'ui-split-button',
  args: { ...args, label: 'Save', 'menu-label': 'More save options' },
  argTypes,
  render: (a) => template(a, items),
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement, index = 0) =>
  root.querySelectorAll<UiSplitButton>('ui-split-button')[index]!;
const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
// Testing Library's toHaveFocus() does not see focus inside a shadow root, so the buttons
// are compared with the shadow root's activeElement.
const item = (el: HTMLElement, value: string) =>
  el.querySelector<UiMenuItem>(`ui-menu-item[value="${value}"]`)!;

/** Playground: change the controls; the chevron opens the menu. */
export const Default: Story = {};

/** `variant` `secondary` (default), `primary` and `danger`. */
export const Variants: Story = {
  render: () => html`
    <div style="display: flex; flex-wrap: wrap; gap: var(--ui-space-gap-md)">
      <ui-split-button label="Save" menu-label="More save options">${items}</ui-split-button>
      <ui-split-button label="Publish" menu-label="More publish options" variant="primary">
        <ui-menu-item value="schedule">Schedule</ui-menu-item>
        <ui-menu-item value="preview">Publish as preview</ui-menu-item>
      </ui-split-button>
      <ui-split-button label="Delete" menu-label="More delete options" variant="danger">
        <ui-menu-item value="all">Delete all versions</ui-menu-item>
      </ui-split-button>
    </div>
  `,
};

/** `size` `sm`, `md` (default) and `lg`. */
export const Sizes: Story = {
  render: () => html`
    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-gap-md)">
      ${(['sm', 'md', 'lg'] as const).map(
        (size) => html`
          <ui-split-button label=${`Save (${size})`} menu-label="More save options" size=${size}
            >${items}</ui-split-button
          >
        `,
      )}
    </div>
  `,
};

/** An icon in the `prefix` slot of the main button. */
export const WithIcon: Story = {
  render: () => html`
    <ui-split-button label="Export" menu-label="Export formats" variant="primary">
      <ui-icon slot="prefix" name="download"></ui-icon>
      <ui-menu-item value="csv">Export as CSV</ui-menu-item>
      <ui-menu-item value="xlsx">Export as Excel</ui-menu-item>
      <ui-divider></ui-divider>
      <ui-menu-item value="settings">Export settings</ui-menu-item>
    </ui-split-button>
  `,
};

/** Open: the menu in the top layer below the split button, focus on the first item. */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(part(el, 'trigger'));
    await expect(part(el, 'panel').matches(':popover-open')).toBe(true);
    await expect(part(el, 'trigger')).toHaveAttribute('aria-expanded', 'true');
    await expect(item(el, 'draft')).toHaveFocus();
  },
};

/** `disabled` disables both buttons. */
export const Disabled: Story = {
  args: { disabled: true },
};

/** The main button fires `ui-activate`; the menu button opens the menu; items fire `ui-select`. */
export const KeyboardInteraction: Story = {
  args: { onActivate: fn(), onOpen: fn(), onSelect: fn() },
  render: ({ onActivate, onOpen, onSelect }) => html`
    <ui-split-button
      label="Save"
      menu-label="More save options"
      @ui-activate=${onActivate as () => void}
      @ui-open=${onOpen as () => void}
      @ui-select=${onSelect as () => void}
    >
      ${items}
    </ui-split-button>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    el.focus(); // the main button
    await expect(el.shadowRoot!.activeElement).toBe(part(el, 'control'));
    await userEvent.keyboard('{Enter}');
    await expect(args.onActivate).toHaveBeenCalledOnce();
    part(el, 'trigger').focus(); // Tab (user-event's tab does not enter shadow roots)
    await userEvent.keyboard('{ArrowDown}');
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await expect(item(el, 'draft')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(args.onSelect).toHaveBeenCalledOnce();
    await expect(el.open).toBe(false);
    await expect(el.shadowRoot!.activeElement).toBe(part(el, 'trigger'));
    await expect(args.onActivate).toHaveBeenCalledOnce();
  },
};

/** Right to left: the menu button is on the left and the menu lines up with the right edge. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <div style="padding-inline: 12rem">
      <ui-split-button label="حفظ" menu-label="خيارات الحفظ">
        <ui-menu-item value="draft">حفظ كمسودة</ui-menu-item>
        <ui-menu-item value="copy">حفظ نسخة</ui-menu-item>
      </ui-split-button>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(part(el, 'trigger'));
    const panel = part(el, 'panel').getBoundingClientRect();
    const unit = el.shadowRoot!.querySelector('.anchor')!.getBoundingClientRect();
    await expect(part(el, 'trigger').getBoundingClientRect().right).toBeLessThanOrEqual(
      part(el, 'control').getBoundingClientRect().left + 1,
    );
    await expect(Math.abs(panel.right - unit.right)).toBeLessThanOrEqual(1);
  },
};
