// Storybook stories for ui-progress (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect } from 'storybook/test';

import './define.js';
import type { UiProgress } from './progress.js';

const { args, argTypes, template } = getStorybookHelpers('ui-progress');

const meta: Meta = {
  title: 'Feedback/Progress',
  component: 'ui-progress',
  args: { ...args, label: 'Uploading report.pdf', value: 40 },
  argTypes,
  render: (a) => html`<div style="max-inline-size: 24rem">${template(a)}</div>`,
};
export default meta;

type Story = StoryObj;

const barOf = (canvasElement: HTMLElement, index = 0) =>
  canvasElement
    .querySelectorAll<UiProgress>('ui-progress')
    [index]!.shadowRoot!.querySelector('[role="progressbar"]')!;

/** Playground: change the controls. */
export const Default: Story = {};

/** `value` out of `max` (default 100). */
export const Determinate: Story = {
  render: () =>
    html`<div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 24rem">
      <ui-progress label="Not started" value="0"></ui-progress>
      <ui-progress label="Uploading report.pdf" value="40"></ui-progress>
      <ui-progress label="Step 3 of 5" value="3" max="5"></ui-progress>
      <ui-progress label="Done" value="100"></ui-progress>
    </div>`,
  play: async ({ canvasElement }) => {
    await expect(barOf(canvasElement, 1)).toHaveAttribute('aria-valuenow', '40');
    await expect(barOf(canvasElement, 2)).toHaveAttribute('aria-valuemax', '5');
  },
};

/** Without `value` the bar is indeterminate: the work has started, but its length is unknown. */
export const Indeterminate: Story = {
  render: () =>
    html`<div style="max-inline-size: 24rem">
      <ui-progress label="Preparing export"></ui-progress>
    </div>`,
  play: async ({ canvasElement }) => {
    await expect(barOf(canvasElement)).not.toHaveAttribute('aria-valuenow');
  },
};

/** Rich label content goes in the `label` slot. */
export const LabelSlot: Story = {
  render: () =>
    html`<div style="max-inline-size: 24rem">
      <ui-progress value="72">
        <span slot="label">Storage used: <strong>72 GB</strong> of 100 GB</span>
      </ui-progress>
    </div>`,
};

/** `--ui-progress-height` and `--ui-progress-indicator-color` restyle the bar. */
export const CustomStyle: Story = {
  render: () =>
    html`<div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 24rem">
      <ui-progress
        label="Thin"
        value="60"
        style="--ui-progress-height: var(--ui-space-1)"
      ></ui-progress>
      <ui-progress
        label="Quota almost reached"
        value="92"
        style="--ui-progress-height: var(--ui-space-3); --ui-progress-indicator-color: var(--ui-color-action-danger-bg)"
      ></ui-progress>
    </div>`,
};

/** Right to left: the bar fills from the right. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 24rem">
      <ui-progress label="جارٍ رفع التقرير" value="30"></ui-progress>
      <ui-progress label="جارٍ التحضير"></ui-progress>
    </div>`,
};
