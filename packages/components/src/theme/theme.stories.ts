// Storybook stories for ui-theme (TDD §6, §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline: each scoped panel
// paints its own surface, so contrast holds in every page theme of the CI sweep.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { adoptTheme, createBrandTheme } from '@heliumui/tokens/brand';
import { html } from 'lit';
import { expect } from 'storybook/test';

import '../badge/define.js';
import '../button/define.js';
import '../card/define.js';
import './define.js';

const { args, argTypes, template } = getStorybookHelpers('ui-theme');

/** Sample content on a surface from the current scope. */
const panel = (title: string) =>
  html`<div
    style="display: grid; gap: var(--ui-space-gap-md); padding: var(--ui-space-inset-md); background: var(--ui-color-surface-default); color: var(--ui-color-text-default); font: var(--ui-font-body-md)"
  >
    <ui-card>
      <h3 slot="header">${title}</h3>
      <p style="margin: 0">Tokens inherit into every component in the scope.</p>
      <div
        slot="footer"
        style="display: flex; flex-wrap: wrap; gap: var(--ui-space-gap-sm); align-items: center"
      >
        <ui-button variant="primary">Save</ui-button>
        <ui-button variant="secondary">Cancel</ui-button>
        <ui-badge variant="success">Active</ui-badge>
      </div>
    </ui-card>
  </div>`;

/** Brand used by the stories; adopted once, as an app would at start-up. */
const BRAND = createBrandTheme({ id: 'story-violet', primary: '#7c3aed', radius: '0.75rem' });
let adopted = false;
const adoptBrand = () => {
  if (!adopted) adoptTheme(BRAND);
  adopted = true;
};

const surface = (canvasElement: HTMLElement, index = 0) =>
  getComputedStyle(canvasElement.querySelectorAll('ui-theme > div')[index]!).backgroundColor;

const meta: Meta = {
  title: 'Utilities/Theme',
  component: 'ui-theme',
  args: { ...args, 'data-ui-theme': 'dark' },
  argTypes,
  render: (a) => template(a, panel('Scoped theme')),
};
export default meta;

type Story = StoryObj;

/** Playground: change the controls. */
export const Default: Story = {};

/** A dark scope next to a light one, whatever the page theme is. */
export const Themes: Story = {
  render: () =>
    html`<div
      style="display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: var(--ui-space-gap-md)"
    >
      <ui-theme data-ui-theme="light">${panel('Light')}</ui-theme>
      <ui-theme data-ui-theme="dark">${panel('Dark')}</ui-theme>
      <ui-theme data-ui-theme="high-contrast">${panel('High contrast')}</ui-theme>
    </div>`,
  play: async ({ canvasElement }) => {
    await expect(surface(canvasElement, 0)).not.toBe(surface(canvasElement, 1));
  },
};

/** `compact`, `comfortable` and `spacious` change control heights and spacing. */
export const Densities: Story = {
  render: () =>
    html`<div style="display: grid; gap: var(--ui-space-gap-md)">
      <ui-theme data-ui-density="compact">${panel('Compact')}</ui-theme>
      <ui-theme data-ui-density="comfortable">${panel('Comfortable')}</ui-theme>
      <ui-theme data-ui-density="spacious">${panel('Spacious')}</ui-theme>
    </div>`,
  play: async ({ canvasElement }) => {
    const [compact, , spacious] = canvasElement.querySelectorAll('ui-button');
    await expect(compact!.getBoundingClientRect().height).toBeLessThan(
      spacious!.getBoundingClientRect().height,
    );
  },
};

/**
 * `data-ui-brand` scopes a brand theme made with `createBrandTheme()` and installed with
 * `adoptTheme()` (`@heliumui/tokens/brand`), for example a tenant preview.
 */
export const Brand: Story = {
  render: () => {
    adoptBrand();
    return html`<div
      style="display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: var(--ui-space-gap-md)"
    >
      <ui-theme>${panel('Default brand')}</ui-theme>
      <ui-theme data-ui-brand="story-violet">${panel('Tenant brand')}</ui-theme>
      <ui-theme data-ui-brand="story-violet" data-ui-theme="dark"
        >${panel('Tenant brand, dark')}</ui-theme
      >
    </div>`;
  },
  play: async ({ canvasElement }) => {
    // The page theme (CI sweeps light, dark and high contrast) picks the brand's values.
    const primary = (i: number) =>
      getComputedStyle(canvasElement.querySelectorAll('ui-theme')[i]!.querySelector('div')!)
        .getPropertyValue('--ui-color-action-primary-bg')
        .trim();
    const theme = document.documentElement.dataset.uiTheme as 'light' | 'dark' | 'high-contrast';
    await expect(primary(1)).toBe(BRAND.values[theme]['--ui-color-action-primary-bg']);
    await expect(primary(2)).toBe(BRAND.values.dark['--ui-color-action-primary-bg']);
    await expect(primary(0)).not.toBe(primary(1));
  },
};

/** Scopes nest: the innermost one wins. */
export const Nested: Story = {
  render: () =>
    html`<ui-theme data-ui-theme="dark">
      <div
        style="display: grid; gap: var(--ui-space-gap-md); padding: var(--ui-space-inset-md); background: var(--ui-color-surface-sunken); color: var(--ui-color-text-default); font: var(--ui-font-body-md)"
      >
        <span>Dark app shell</span>
        <ui-theme data-ui-theme="light" data-ui-density="compact"
          >${panel('Light, compact preview')}</ui-theme
        >
      </div>
    </ui-theme>`,
};

/** Right to left: direction is independent of the theme scope. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`<ui-theme data-ui-theme="dark">${panel('سمة داكنة')}</ui-theme>`,
};
