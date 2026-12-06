// Storybook stories for ui-badge (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect } from 'storybook/test';

import './define.js';
import type { UiBadge } from './badge.js';

const { args, argTypes, template } = getStorybookHelpers('ui-badge');

const meta: Meta = {
  title: 'Data display/Badge',
  component: 'ui-badge',
  args,
  argTypes,
  render: (a) => template(a, html`Draft`),
};
export default meta;

type Story = StoryObj;

const row = 'display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-gap-md)';
const visualOf = (host: UiBadge) => host.shadowRoot!.querySelector('span')!;

/** Playground: change the controls. */
export const Default: Story = {};

/** Status colours: `neutral` (the default), `info`, `success`, `warning` and `danger`. */
export const Variants: Story = {
  render: () =>
    html`<div style=${row}>
      <ui-badge>Draft</ui-badge>
      <ui-badge variant="info">In review</ui-badge>
      <ui-badge variant="success">Paid</ui-badge>
      <ui-badge variant="warning">Due soon</ui-badge>
      <ui-badge variant="danger">Overdue</ui-badge>
    </div>`,
};

/** Sizes `sm`, `md` (the default) and `lg`. */
export const Sizes: Story = {
  render: () =>
    html`<div style=${row}>
      <ui-badge size="sm" variant="info">Small</ui-badge>
      <ui-badge size="md" variant="info">Medium</ui-badge>
      <ui-badge size="lg" variant="info">Large</ui-badge>
    </div>`,
};

/** `count` shows a number; above `max` (99 by default) it shows "99+". */
export const Count: Story = {
  render: () =>
    html`<div style=${row}>
      <ui-badge count="3" label="3 unread messages"></ui-badge>
      <ui-badge count="42" variant="danger" label="42 errors"></ui-badge>
      <ui-badge count="1200" variant="danger" label="More than 99 errors"></ui-badge>
      <ui-badge count="12" max="9" variant="info" label="More than 9 updates"></ui-badge>
    </div>`,
  play: async ({ canvasElement }) => {
    const [, , capped, small] = canvasElement.querySelectorAll<UiBadge>('ui-badge');
    await expect(visualOf(capped!).textContent).toBe('99+');
    await expect(visualOf(small!).textContent).toBe('9+');
  },
};

/** `dot` shows only a coloured dot; `label` says what it means. */
export const Dot: Story = {
  render: () =>
    html`<div style="${row}; font: var(--ui-font-body-md)">
      <span><ui-badge dot variant="success" label="Online"></ui-badge> Ada Lovelace</span>
      <span><ui-badge dot variant="warning" label="Away"></ui-badge> Grace Hopper</span>
      <span><ui-badge dot variant="danger" label="Busy"></ui-badge> Alan Turing</span>
    </div>`,
  play: async ({ canvasElement }) => {
    const dot = canvasElement.querySelector<UiBadge>('ui-badge')!;
    await expect(dot.shadowRoot!.querySelector('.vh')!.textContent).toBe('Online');
  },
};

/** A badge next to a heading or in a table cell keeps to its content's width. */
export const InContext: Story = {
  render: () =>
    html`<div style="display: grid; gap: var(--ui-space-gap-md); font: var(--ui-font-body-md)">
      <h3 style="font: var(--ui-font-heading-sm); margin: 0">
        Invoice INV-1042 <ui-badge variant="danger">Overdue</ui-badge>
      </h3>
      <span>Notifications <ui-badge count="5" label="5 new notifications"></ui-badge></span>
    </div>`,
};

/** Right to left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<div style=${row}>
      <ui-badge variant="success">مدفوع</ui-badge>
      <ui-badge count="150" variant="danger" label="أكثر من 99 خطأ"></ui-badge>
    </div>`,
};
