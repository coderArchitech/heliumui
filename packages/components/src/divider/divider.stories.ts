// Storybook stories for ui-divider (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect } from 'storybook/test';

import './define.js';
import type { UiDivider } from './divider.js';

const { args, argTypes, template } = getStorybookHelpers('ui-divider');

const meta: Meta = {
  title: 'Layout/Divider',
  component: 'ui-divider',
  args,
  argTypes,
  render: (a) =>
    html`<div style="font: var(--ui-font-body-md); display: flex; flex-direction: column">
      <span>Above</span>${template(a)}<span>Below</span>
    </div>`,
};
export default meta;

type Story = StoryObj;

const separatorOf = (canvasElement: HTMLElement, index = 0) =>
  canvasElement
    .querySelectorAll<UiDivider>('ui-divider')
    [index]!.shadowRoot!.querySelector('[role="separator"]')!;

/** Playground: change the controls. */
export const Default: Story = {};

/** Between sections of a page or a card. */
export const Horizontal: Story = {
  render: () =>
    html`<section style="font: var(--ui-font-body-md); max-inline-size: 40ch">
      <h3 style="font: var(--ui-font-heading-sm); margin: 0">Billing address</h3>
      <p style="margin: 0">Lindenstraße 1, 10969 Berlin</p>
      <ui-divider></ui-divider>
      <h3 style="font: var(--ui-font-heading-sm); margin: 0">Payment method</h3>
      <p style="margin: 0">Visa ending 4242</p>
    </section>`,
};

/** `orientation="vertical"` separates items in a row and stretches to its height. */
export const Vertical: Story = {
  render: () =>
    html`<div style="display: flex; align-items: center; font: var(--ui-font-body-md)">
      <span>Edit</span>
      <ui-divider orientation="vertical"></ui-divider>
      <span>Duplicate</span>
      <ui-divider orientation="vertical"></ui-divider>
      <span>Archive</span>
    </div>`,
  play: async ({ canvasElement }) => {
    await expect(separatorOf(canvasElement)).toHaveAttribute('aria-orientation', 'vertical');
  },
};

/** `label` shows text in the middle of the line and names the separator. */
export const WithLabel: Story = {
  render: () =>
    html`<div style="max-inline-size: 40ch; font: var(--ui-font-body-md)">
      <span>Sign in with your work account</span>
      <ui-divider label="or"></ui-divider>
      <span>Sign in with a one-time code</span>
    </div>`,
  play: async ({ canvasElement }) => {
    await expect(separatorOf(canvasElement)).toHaveAttribute('aria-labelledby', 'l');
  },
};

/** Rich label content goes in the `label` slot. */
export const LabelSlot: Story = {
  render: () =>
    html`<div style="max-inline-size: 40ch">
      <ui-divider
        ><span slot="label">Archived <strong>2025</strong></span></ui-divider
      >
    </div>`,
};

/** A vertical divider with a label. */
export const VerticalWithLabel: Story = {
  render: () =>
    html`<div
      style="display: flex; align-items: stretch; block-size: 8rem; font: var(--ui-font-body-md)"
    >
      <span style="align-self: center">Upload a file</span>
      <ui-divider orientation="vertical" label="or"></ui-divider>
      <span style="align-self: center">Paste a link</span>
    </div>`,
};

/** Right to left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<div style="font: var(--ui-font-body-md); max-inline-size: 40ch">
      <span>تسجيل الدخول بحساب العمل</span>
      <ui-divider label="أو"></ui-divider>
      <div style="display: flex; align-items: center">
        <span>تعديل</span><ui-divider orientation="vertical"></ui-divider><span>حذف</span>
      </div>
    </div>`,
};
