// Storybook stories for ui-button-group (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';
import { copy, edit, trash } from '@heliumui/icons';

import '../button/define.js';
import '../icon-button/define.js';
import { registerIcons } from '../icon/icon.js';
import '../menu/define.js';
import './define.js';
import type { UiButtonGroup } from './button-group.js';

registerIcons({ copy, edit, trash });

const { args, argTypes, template } = getStorybookHelpers('ui-button-group');

const buttons = html`
  <ui-button>Day</ui-button>
  <ui-button>Week</ui-button>
  <ui-button>Month</ui-button>
`;

const meta: Meta = {
  title: 'Actions/Button group',
  component: 'ui-button-group',
  args: { ...args, label: 'Calendar range' },
  argTypes,
  render: (a) => template(a, buttons),
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiButtonGroup>('ui-button-group')!;
// Focus is on the inner native button; `toHaveFocus()` on the ui-button host checks
// `document.activeElement`, which is that host.

/** Playground: change the controls. */
export const Default: Story = {};

/** Borders of neighbouring buttons overlap; filled buttons (primary, danger) keep a hairline gap. */
export const Variants: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-md); justify-items: start">
      <ui-button-group label="Secondary">${buttons}</ui-button-group>
      <ui-button-group label="Primary">
        <ui-button variant="primary">Save</ui-button>
        <ui-button variant="primary">Publish</ui-button>
      </ui-button-group>
      <ui-button-group label="Small">
        <ui-button size="sm">Undo</ui-button>
        <ui-button size="sm">Redo</ui-button>
      </ui-button-group>
    </div>
  `,
};

/** `orientation="vertical"` stacks the buttons at one width and rounds the top and bottom. */
export const Vertical: Story = {
  args: { orientation: 'vertical' },
};

/** Icon buttons, each with its `label`, in a `roving` toolbar. */
export const IconButtons: Story = {
  render: () => html`
    <ui-button-group label="Item actions" roving>
      <ui-icon-button label="Edit" icon="edit" variant="secondary"></ui-icon-button>
      <ui-icon-button label="Copy" icon="copy" variant="secondary"></ui-icon-button>
      <ui-icon-button label="Delete" icon="trash" variant="secondary"></ui-icon-button>
    </ui-button-group>
  `,
};

/** A `ui-menu` around the last button: the group rounds its trigger as the end of the group. */
export const WithMenu: Story = {
  render: () => html`
    <ui-button-group label="File actions">
      <ui-button>Open</ui-button>
      <ui-button>Save</ui-button>
      <ui-menu>
        <ui-button slot="trigger">More</ui-button>
        <ui-menu-item value="rename">Rename</ui-menu-item>
        <ui-menu-item value="delete">Delete</ui-menu-item>
      </ui-menu>
    </ui-button-group>
  `,
};

/** A disabled button stays attached; with `roving` the arrow keys skip it. */
export const Disabled: Story = {
  render: () => html`
    <ui-button-group label="Pages" roving>
      <ui-button>Previous</ui-button>
      <ui-button disabled>Current</ui-button>
      <ui-button>Next</ui-button>
    </ui-button-group>
  `,
  play: async ({ canvasElement }) => {
    const [previous, , next] = host(canvasElement).buttons;
    (previous as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(next).toHaveFocus();
  },
};

/**
 * `roving`: one tab stop (a toolbar); the arrow keys move between the buttons and wrap. The
 * group fires no events of its own; the buttons' clicks reach the app.
 */
export const KeyboardInteraction: Story = {
  args: { roving: true, onClick: fn() },
  render: (a) => html`
    <ui-button-group label="Calendar range" roving @click=${a.onClick as () => void}>
      ${buttons}
    </ui-button-group>
  `,
  play: async ({ args, canvasElement }) => {
    const [day, week, month] = host(canvasElement).buttons;
    await userEvent.tab();
    await expect(day).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(week).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(month).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(day).toHaveFocus();
    await expect(args.onClick).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

/** Right to left: the first button is at the right, with the outer corners mirrored. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <ui-button-group label="المدى" roving>
      <ui-button>يوم</ui-button>
      <ui-button>أسبوع</ui-button>
      <ui-button>شهر</ui-button>
    </ui-button-group>
  `,
  play: async ({ canvasElement }) => {
    const [day, week] = host(canvasElement).buttons;
    (day as HTMLElement).focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(week).toHaveFocus();
    await expect(day!.getBoundingClientRect().left).toBeGreaterThan(
      week!.getBoundingClientRect().left,
    );
  },
};
