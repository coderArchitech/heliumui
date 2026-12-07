// Storybook stories for ui-visually-hidden (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect } from 'storybook/test';

import './define.js';

const { args, argTypes, template } = getStorybookHelpers('ui-visually-hidden');

const text = 'font: var(--ui-font-body-md); color: var(--ui-color-text-default)';

const meta: Meta = {
  title: 'Utilities/Visually hidden',
  component: 'ui-visually-hidden',
  args,
  argTypes,
  render: (a) =>
    html`<p style=${text}>
      Visible text, then hidden text: ${template(a, html`Only screen readers read this sentence.`)}
    </p>`,
};
export default meta;

type Story = StoryObj;

/** The hidden sentence takes no space; screen readers read it after the visible text. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('ui-visually-hidden')!;
    await expect(el.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  },
};

/** Gives an icon-only native button its name. */
export const IconButtonName: Story = {
  render: () =>
    html`<button
      style="display: inline-grid; place-items: center; inline-size: var(--ui-control-height-md); block-size: var(--ui-control-height-md); border: var(--ui-border-width) solid var(--ui-color-action-secondary-border); border-radius: var(--ui-radius-control); background: var(--ui-color-action-secondary-bg); color: var(--ui-color-action-secondary-fg)"
    >
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
      <ui-visually-hidden>Close dialog</ui-visually-hidden>
    </button>`,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Close dialog' })).toBeVisible();
  },
};

/** Adds context that sighted users get from the layout. */
export const ExtraContext: Story = {
  render: () =>
    html`<table style=${`${text}; border-collapse: collapse`}>
      <caption>
        <ui-visually-hidden>Invoices, sorted by due date</ui-visually-hidden>
      </caption>
      <thead>
        <tr>
          <th style="text-align: start; padding-inline-end: var(--ui-space-4)">Invoice</th>
          <th style="text-align: start">Due</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="padding-inline-end: var(--ui-space-4)">INV-0042</td>
          <td>12 Dec</td>
        </tr>
      </tbody>
    </table>`,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('table', { name: 'Invoices, sorted by due date' })).toBeVisible();
  },
};

/** A skip link: hidden until it gets keyboard focus, then shown in place. */
export const SkipLink: Story = {
  render: () =>
    html`<div style=${text}>
      <ui-visually-hidden>
        <a href="#main-content" style="color: var(--ui-color-text-link)">Skip to main content</a>
      </ui-visually-hidden>
      <nav aria-label="Main">Navigation…</nav>
      <main id="main-content">Main content</main>
    </div>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ui-visually-hidden')!;
    await expect(host.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    host.querySelector('a')!.focus();
    await expect(host.getBoundingClientRect().width).toBeGreaterThan(1);
    host.querySelector('a')!.blur();
  },
};

/** Right to left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<p style=${text}>السعر <ui-visually-hidden>بدون ضريبة</ui-visually-hidden> ١٠ €</p>`,
};
