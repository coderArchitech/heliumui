// Foundations stories: the token theme and density on plain markup. They prove the toolbar
// globals reach the canvas and give the storybook Vitest project (axe included) something to
// check before the first component stories land (P0-45).
import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect } from 'storybook/test';

const meta: Meta = {
  title: 'Foundations/Theme',
  tags: ['!autodocs'],
};
export default meta;

type Story = StoryObj;

const surfaces = ['default', 'raised', 'sunken', 'overlay'] as const;
const texts = ['default', 'muted', 'link', 'danger', 'success', 'warning', 'info'] as const;

const card = (surface: string) => html`
  <div
    data-testid="surface-${surface}"
    style="
      background: var(--ui-color-surface-${surface});
      border: 1px solid var(--ui-color-border-subtle);
      border-radius: var(--ui-radius-surface);
      padding: var(--ui-space-inset-md);
      box-shadow: var(--ui-elevation-raised);
    "
  >
    <strong>surface-${surface}</strong>
    ${texts.map(
      (t) =>
        html`<p style="margin-block: var(--ui-space-1); color: var(--ui-color-text-${t})">
          text-${t}
        </p>`,
    )}
  </div>
`;

/** Surfaces and text colours of the current theme. Switch Theme in the toolbar. */
export const Surfaces: Story = {
  render: () => html`
    <div
      style="display: grid; gap: var(--ui-space-gap-lg); grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));"
    >
      ${surfaces.map(card)}
    </div>
  `,
  play: async ({ canvas, globals }) => {
    await expect(document.documentElement).toHaveAttribute('data-ui-theme', globals.theme);
    const surface = canvas.getByTestId('surface-default');
    const expected = getComputedStyle(document.documentElement)
      .getPropertyValue('--ui-color-surface-default')
      .trim();
    await expect(expected).not.toBe('');
    await expect(getComputedStyle(surface).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  },
};

/** Control heights and spacing of the current density. Switch Density in the toolbar. */
export const Density: Story = {
  render: () => html`
    <div style="display: flex; gap: var(--ui-space-gap-md); align-items: end;">
      ${(['sm', 'md', 'lg'] as const).map(
        (size) =>
          html`<div
            data-testid="height-${size}"
            style="
            box-sizing: border-box;
            block-size: var(--ui-control-height-${size});
            padding-inline: var(--ui-space-inline-${size});
            display: flex;
            align-items: center;
            border: 1px solid var(--ui-color-border-default);
            border-radius: var(--ui-radius-control);
          "
          >
            control-height-${size}
          </div>`,
      )}
    </div>
  `,
  play: async ({ canvas, globals }) => {
    await expect(document.documentElement).toHaveAttribute('data-ui-density', globals.density);
    const token = getComputedStyle(document.documentElement)
      .getPropertyValue('--ui-control-height-md')
      .trim();
    const px = parseFloat(token) * parseFloat(getComputedStyle(document.documentElement).fontSize);
    await expect(canvas.getByTestId('height-md').getBoundingClientRect().height).toBeCloseTo(px, 0);
  },
};

/** Logical properties flip with `dir`; this story runs right to left. */
export const RightToLeft: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <p
      data-testid="rtl"
      style="border-inline-start: 4px solid var(--ui-color-border-strong); padding-inline-start: var(--ui-space-2);"
    >
      The bar sits on the inline start edge, which is the right edge in RTL.
    </p>
  `,
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    const p = canvas.getByTestId('rtl');
    await expect(getComputedStyle(p).borderRightWidth).toBe('4px');
  },
};
