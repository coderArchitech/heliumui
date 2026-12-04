// Storybook stories for ui-icon-button (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline, so every
// variant, size and state has one.
//
// Testing Library queries do not cross shadow roots, so play functions find the host and assert
// on it; with delegatesFocus the host is document.activeElement while its inner button has focus.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';
import { arrowRight, close, edit, moreHorizontal, search, settings, trash } from '@heliumui/icons';

import './define.js';
import '../icon/define.js';
import { registerIcons } from '../icon/icon.js';
import type { UiIconButton } from './icon-button.js';

// Apps register only the icons they use.
registerIcons({
  close,
  edit,
  search,
  settings,
  trash,
  'arrow-right': arrowRight,
  'more-horizontal': moreHorizontal,
});

const { args, argTypes, template } = getStorybookHelpers('ui-icon-button');

const meta: Meta = {
  title: 'Actions/Icon button',
  component: 'ui-icon-button',
  args: { ...args, label: 'Settings', icon: 'settings' },
  argTypes,
  render: (a) => template(a),
};
export default meta;

type Story = StoryObj;

const row = (content: unknown) =>
  html`<div
    style="display: flex; flex-wrap: wrap; gap: var(--ui-space-gap-md); align-items: center"
  >
    ${content}
  </div>`;

const variants = ['ghost', 'secondary', 'primary', 'danger'] as const;
const sizes = ['sm', 'md', 'lg'] as const;
const hostOf = (canvasElement: HTMLElement, index = 0) =>
  canvasElement.querySelectorAll<UiIconButton>('ui-icon-button')[index]!;

/** Playground: change the controls. */
export const Default: Story = {};

/** Every variant. `ghost` (the default) suits toolbars and table rows. */
export const Variants: Story = {
  render: () =>
    row(
      variants.map(
        (v) => html`<ui-icon-button variant=${v} icon="edit" label="Edit (${v})"></ui-icon-button>`,
      ),
    ),
};

/** Every size, in two variants. Each one is square and at least 24 × 24 px. */
export const Sizes: Story = {
  render: () =>
    html`${['ghost', 'secondary'].map((variant) =>
      row(
        sizes.map(
          (s) =>
            html`<ui-icon-button
              variant=${variant}
              size=${s}
              icon="settings"
              label="Settings (${s})"
            ></ui-icon-button>`,
        ),
      ),
    )}`,
};

/** Disabled icon buttons cannot be focused or activated. */
export const Disabled: Story = {
  render: () =>
    row(
      variants.map(
        (v) =>
          html`<ui-icon-button variant=${v} icon="trash" label="Delete" disabled></ui-icon-button>`,
      ),
    ),
  play: async ({ canvasElement }) => {
    const control = hostOf(canvasElement).shadowRoot!.querySelector('button')!;
    await expect(control).toBeDisabled();
  },
};

/**
 * Without `icon`, the default slot holds the icon: a `<ui-icon>` or an inline SVG in your own
 * markup. It stays decorative; the name comes from `label`.
 */
export const SlottedIcon: Story = {
  render: () =>
    row(html`
      <ui-icon-button label="Search"><ui-icon name="search"></ui-icon></ui-icon-button>
      <ui-icon-button label="Add" variant="secondary">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </ui-icon-button>
    `),
};

/** A rich name goes in the `label` slot; it is visually hidden like the attribute. */
export const LabelSlot: Story = {
  render: () =>
    html`<ui-icon-button icon="close"
      ><span slot="label">Dismiss the <em>billing</em> alert</span></ui-icon-button
    >`,
};

/** A toolbar of icon buttons, each with its own label. */
export const Toolbar: Story = {
  render: () =>
    html`<div role="toolbar" aria-label="Document" style="display: flex; gap: var(--ui-space-1)">
      <ui-icon-button icon="edit" label="Rename"></ui-icon-button>
      <ui-icon-button icon="search" label="Find"></ui-icon-button>
      <ui-icon-button icon="more-horizontal" label="More actions"></ui-icon-button>
    </div>`,
};

/** Enter and Space activate the focused icon button. */
export const KeyboardInteraction: Story = {
  args: { onClick: fn() },
  render: ({ onClick }) =>
    html`<ui-icon-button icon="close" label="Close" @click=${onClick}></ui-icon-button>`,
  play: async ({ args, canvasElement }) => {
    const host = hostOf(canvasElement);
    host.focus();
    await expect(host).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await expect(args.onClick).toHaveBeenCalledTimes(2);
  },
};

/** Compact density still gives every icon button at least a 24 × 24 px target (WCAG 2.5.8). */
export const CompactTargetSize: Story = {
  globals: { density: 'compact' },
  render: () =>
    row(
      sizes.map(
        (s) => html`<ui-icon-button size=${s} icon="settings" label="Settings"></ui-icon-button>`,
      ),
    ),
  play: async ({ canvasElement }) => {
    for (const host of canvasElement.querySelectorAll('ui-icon-button')) {
      await host.updateComplete;
      const rect = host.shadowRoot!.querySelector('[part="control"]')!.getBoundingClientRect();
      await expect(rect.width).toBeGreaterThanOrEqual(24);
      await expect(rect.height).toBeGreaterThanOrEqual(24);
    }
  },
};

/** Right to left: directional icons (`flip` in `icons.json`) mirror. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    row(html`
      <ui-icon-button icon="arrow-right" label="Next"></ui-icon-button>
      <ui-icon-button icon="close" label="Close"></ui-icon-button>
    `),
  play: async ({ canvasElement }) => {
    const svg = hostOf(canvasElement).shadowRoot!.querySelector('svg')!;
    await expect(getComputedStyle(svg).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)');
  },
};
