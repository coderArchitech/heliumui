// Storybook stories for ui-grid (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect } from 'storybook/test';

import './define.js';
import type { UiGrid } from './grid.js';

const { args, argTypes, template } = getStorybookHelpers('ui-grid');

/** A visible box, so the layout shows. */
const box = (text: string, style = '') =>
  html`<div
    style="padding: var(--ui-space-inset-sm); border: var(--ui-border-width) solid var(--ui-color-border-default); border-radius: var(--ui-radius-md); background: var(--ui-color-surface-raised); color: var(--ui-color-text-default); font: var(--ui-font-body-md); ${style}"
  >
    ${text}
  </div>`;

const boxes = (count: number) => Array.from({ length: count }, (_, i) => box(`Item ${i + 1}`));

const meta: Meta = {
  title: 'Layout/Grid',
  component: 'ui-grid',
  args: { ...args, columns: 3 },
  argTypes,
  render: (a) => template(a, html`${boxes(6)}`),
};
export default meta;

type Story = StoryObj;

const columnsOf = (el: UiGrid) =>
  getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length;

/** Playground: change the controls and the canvas width. */
export const Default: Story = {};

/** Without `columns`: as many columns of at least `--ui-grid-min-column-width` (16rem) as fit. */
export const AutoColumns: Story = {
  render: () => html`<ui-grid>${boxes(5)}</ui-grid>`,
};

/**
 * `columns` is a maximum. The same grid at two widths: four columns where they are at least
 * 8rem wide, two in a 20rem box.
 */
export const Columns: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg)">
      <ui-grid columns="4" style="--ui-grid-min-column-width: 8rem">${boxes(8)}</ui-grid>
      <div style="max-inline-size: 20rem">
        <ui-grid columns="4" style="--ui-grid-min-column-width: 8rem">${boxes(4)}</ui-grid>
      </div>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const [wide, narrow] = canvasElement.querySelectorAll<UiGrid>('ui-grid');
    await expect(columnsOf(wide!)).toBe(4);
    await expect(columnsOf(narrow!)).toBe(2);
  },
};

/** `--ui-grid-min-column-width: 0px` keeps `columns` columns at any width. */
export const FixedColumns: Story = {
  render: () => html`
    <div style="max-inline-size: 20rem">
      <ui-grid columns="3" gap="sm" style="--ui-grid-min-column-width: 0px">${boxes(6)}</ui-grid>
    </div>
  `,
};

/** Gaps from the `--ui-space-gap-*` tokens: `none`, `sm`, `md` (the default) and `lg`. */
export const Gaps: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg)">
      ${(['none', 'sm', 'md', 'lg'] as const).map(
        (gap) =>
          html`<ui-grid columns="4" gap=${gap} style="--ui-grid-min-column-width: 0px"
            >${boxes(4).map(() => box(gap))}</ui-grid
          >`,
      )}
    </div>
  `,
};

/** A child spans columns with `grid-column: span 2`; `align="start"` keeps short items short. */
export const SpansAndAlignment: Story = {
  render: () => html`
    <ui-grid columns="3" align="start" style="--ui-grid-min-column-width: 8rem">
      ${box('Spans two columns', 'grid-column: span 2')} ${box('One')}
      ${box('Taller item with more text that wraps onto several lines')} ${box('Short')}
      ${box('Short')}
    </ui-grid>
  `,
};

/** Right to left: columns run from the right edge. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <ui-grid columns="3" style="--ui-grid-min-column-width: 0px">
      ${box('واحد')} ${box('اثنان')} ${box('ثلاثة')}
    </ui-grid>
  `,
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector<UiGrid>('ui-grid')!;
    const [first, second] = [...el.children].map((c) => c.getBoundingClientRect());
    await expect(first!.left).toBeGreaterThan(second!.left);
  },
};
