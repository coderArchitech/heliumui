// Storybook stories for ui-spinner (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect } from 'storybook/test';

import './define.js';
import type { UiSpinner } from './spinner.js';

const { args, argTypes, template } = getStorybookHelpers('ui-spinner');

const meta: Meta = {
  title: 'Feedback/Spinner',
  component: 'ui-spinner',
  args,
  argTypes,
  render: (a) => html`<div style="color: var(--ui-color-text-default)">${template(a)}</div>`,
};
export default meta;

type Story = StoryObj;

const barOf = (canvasElement: HTMLElement, index = 0) =>
  canvasElement
    .querySelectorAll<UiSpinner>('ui-spinner')
    [index]!.shadowRoot!.querySelector('[role="progressbar"]')!;

/** Playground: change the controls. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(barOf(canvasElement)).toHaveAttribute('aria-label', 'Loading');
    await expect(barOf(canvasElement)).not.toHaveAttribute('aria-valuenow');
  },
};

/** `sm`, `md` (default) and `lg`, from the icon size tokens. */
export const Sizes: Story = {
  render: () =>
    html`<div
      style="display: flex; align-items: center; gap: var(--ui-space-gap-md); color: var(--ui-color-text-default)"
    >
      <ui-spinner size="sm"></ui-spinner>
      <ui-spinner></ui-spinner>
      <ui-spinner size="lg"></ui-spinner>
    </div>`,
};

/** `label` says what is loading. */
export const WithLabel: Story = {
  render: () =>
    html`<div style="color: var(--ui-color-text-default)">
      <ui-spinner label="Loading invoices"></ui-spinner>
    </div>`,
  play: async ({ canvasElement }) => {
    await expect(barOf(canvasElement)).toHaveAttribute('aria-label', 'Loading invoices');
  },
};

/** The spinner follows the text colour; `--ui-spinner-color` sets its own. */
export const Colour: Story = {
  render: () =>
    html`<div
      style="display: flex; align-items: center; gap: var(--ui-space-gap-md); color: var(--ui-color-text-muted)"
    >
      <ui-spinner></ui-spinner>
      <ui-spinner style="--ui-spinner-color: var(--ui-color-action-primary-bg)"></ui-spinner>
      <span
        style="display: inline-flex; padding: var(--ui-space-inset-sm); background: var(--ui-color-surface-inverse); color: var(--ui-color-text-inverse)"
        ><ui-spinner></ui-spinner
      ></span>
    </div>`,
};

/** Next to text that already says what is happening; the spinner keeps its own name. */
export const InlineWithText: Story = {
  render: () =>
    html`<p
      style="display: flex; align-items: center; gap: var(--ui-space-gap-sm); margin: 0; font: var(--ui-font-body-md); color: var(--ui-color-text-default)"
    >
      <ui-spinner size="sm" label="Syncing"></ui-spinner>
      Syncing 24 records…
    </p>`,
};

/** A region that is loading: mark it `aria-busy` while the spinner shows. */
export const LoadingRegion: Story = {
  render: () =>
    html`<section
      aria-busy="true"
      aria-label="Recent orders"
      style="display: grid; place-items: center; min-block-size: 8rem; border: var(--ui-border-width) dashed var(--ui-color-border-default); color: var(--ui-color-text-default)"
    >
      <ui-spinner size="lg" label="Loading recent orders"></ui-spinner>
    </section>`,
};

/**
 * Right to left. The default name comes from the registered translation for the page
 * language (`registerTranslation`); here `label` gives the Arabic name.
 */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<div
      style="display: flex; gap: var(--ui-space-gap-sm); align-items: center; font: var(--ui-font-body-md); color: var(--ui-color-text-default)"
    >
      <ui-spinner label="جارٍ تحميل الطلبات"></ui-spinner><span>الطلبات</span>
    </div>`,
};
