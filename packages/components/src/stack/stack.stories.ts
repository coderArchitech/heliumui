// Storybook stories for ui-stack (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect } from 'storybook/test';

import '../styles/layout.css';
import './define.js';

const { args, argTypes, template } = getStorybookHelpers('ui-stack');

/** A visible box, so the layout shows. */
const box = (text: string, size = '') =>
  html`<div
    style="padding: var(--ui-space-inset-sm); border: var(--ui-border-width) solid var(--ui-color-border-default); border-radius: var(--ui-radius-md); background: var(--ui-color-surface-raised); color: var(--ui-color-text-default); font: var(--ui-font-body-md); ${size}"
  >
    ${text}
  </div>`;

const meta: Meta = {
  title: 'Layout/Stack',
  component: 'ui-stack',
  args,
  argTypes,
  render: (a) => template(a, html`${box('One')}${box('Two')}${box('Three')}`),
};
export default meta;

type Story = StoryObj;

/** Playground: change the controls. */
export const Default: Story = {};

/** `direction="row"` lays children along the inline direction. */
export const Row: Story = {
  render: () =>
    html`<ui-stack direction="row">${box('One')}${box('Two')}${box('Three')}</ui-stack>`,
};

/** Gaps from the `--ui-space-gap-*` tokens: `none`, `sm`, `md` (the default) and `lg`. */
export const Gaps: Story = {
  render: () =>
    html`<ui-stack gap="lg">
      ${['none', 'sm', 'md', 'lg'].map(
        (gap) =>
          html`<ui-stack direction="row" gap=${gap}>${box(gap)}${box(gap)}${box(gap)}</ui-stack>`,
      )}
    </ui-stack>`,
};

/** `wrap` moves children that do not fit to the next line. */
export const Wrap: Story = {
  render: () =>
    html`<div style="max-inline-size: 20rem">
      <ui-stack direction="row" wrap gap="sm">
        ${['Design', 'Research', 'Engineering', 'Support', 'Sales', 'Finance'].map((t) => box(t))}
      </ui-stack>
    </div>`,
};

/** `align` places children on the cross axis; `justify` distributes them on the main axis. */
export const Alignment: Story = {
  render: () =>
    html`<ui-stack gap="lg">
      ${(['start', 'center', 'end', 'stretch', 'baseline'] as const).map(
        (align) =>
          html`<ui-stack direction="row" align=${align} style="min-block-size: 4rem">
            ${box(`align ${align}`)}${box('Taller', 'padding-block: var(--ui-space-inset-lg)')}
          </ui-stack>`,
      )}
      ${(['start', 'center', 'end', 'between'] as const).map(
        (justify) =>
          html`<ui-stack direction="row" justify=${justify}>
            ${box(`justify ${justify}`)}${box('B')}
          </ui-stack>`,
      )}
    </ui-stack>`,
};

/** A form footer: actions at the inline end, a link at the start. */
export const Toolbar: Story = {
  render: () =>
    html`<ui-stack direction="row" justify="between" align="center">
      ${box('Cancel')}
      <ui-stack direction="row" gap="sm">${box('Save draft')}${box('Publish')}</ui-stack>
    </ui-stack>`,
};

/** The same layout as CSS classes from `@heliumui/ui/styles/layout.css`, without JavaScript. */
export const CssClasses: Story = {
  render: () =>
    html`<div class="ui-stack ui-stack-gap-lg">
      <div class="ui-stack ui-stack-row ui-stack-gap-sm ui-stack-align-center">
        ${box('One')}${box('Two')}${box('Three')}
      </div>
      <div class="ui-stack ui-stack-row ui-stack-justify-between">${box('Start')}${box('End')}</div>
    </div>`,
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector<HTMLElement>('.ui-stack-row')!;
    await expect(getComputedStyle(row).flexDirection).toBe('row');
    await expect(getComputedStyle(row).alignItems).toMatch(/^(flex-)?center$/);
  },
};

/** Right to left: a row starts at the right. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<ui-stack direction="row">${box('واحد')}${box('اثنان')}${box('ثلاثة')}</ui-stack>`,
};
