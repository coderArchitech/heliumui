// Storybook stories for ui-icon (TDD §16, §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
//
// Testing Library queries do not cross shadow roots, so play functions assert on the host and
// its shadow root.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';
import * as allIcons from '@heliumui/icons';
import metadata from '@heliumui/icons/icons.json';

import './define.js';
import '../button/define.js';
import { registerIcons } from './icon.js';
import type { UiIcon } from './icon.js';

// Stories register every icon; apps register only the ones they use.
registerIcons(
  Object.fromEntries(
    metadata.icons.map((icon) => [icon.name, allIcons[icon.export as keyof typeof allIcons]]),
  ),
);

const { args, argTypes, template } = getStorybookHelpers('ui-icon');

const meta: Meta = {
  title: 'Media/Icon',
  component: 'ui-icon',
  args: { ...args, name: 'save' },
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

const svgOf = (el: Element | null) => el?.shadowRoot?.querySelector('svg') ?? null;

/** Playground: change the controls. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const icon = canvasElement.querySelector<UiIcon>('ui-icon')!;
    await expect(svgOf(icon)).not.toBeNull();
  },
};

/** Every icon in `@heliumui/icons`, by category. */
export const Gallery: Story = {
  render: () =>
    html`${metadata.categories.map(
      (category) =>
        html`<h3 style="font: var(--ui-font-label-md)">${category}</h3>
          ${row(
            metadata.icons
              .filter((icon) => icon.category === category)
              .map(
                (icon) =>
                  html`<span
                    style="display: inline-flex; flex-direction: column; align-items: center; gap: var(--ui-space-1); inline-size: 7rem; font: var(--ui-font-body-sm)"
                    ><ui-icon name=${icon.name} style="font-size: 1.5rem"></ui-icon
                    >${icon.name}</span
                  >`,
              ),
          )}`,
    )}`,
};

/** Size follows `font-size`; `--ui-icon-size` overrides it. */
export const Sizes: Story = {
  render: () =>
    row(html`
      <ui-icon name="settings" style="font-size: 16px"></ui-icon>
      <ui-icon name="settings" style="font-size: 24px"></ui-icon>
      <ui-icon name="settings" style="font-size: 32px"></ui-icon>
      <ui-icon name="settings" style="--ui-icon-size: 48px"></ui-icon>
    `),
  play: async ({ canvasElement }) => {
    const icons = canvasElement.querySelectorAll('ui-icon');
    await expect(icons[0]!.getBoundingClientRect().width).toBe(16);
    await expect(icons[3]!.getBoundingClientRect().width).toBe(48);
  },
};

/** Colour follows `currentColor`, so icons take the text colour around them. */
export const Colours: Story = {
  render: () =>
    row(html`
      <span style="color: var(--ui-color-text-default)"><ui-icon name="info"></ui-icon></span>
      <span style="color: var(--ui-color-text-success)"><ui-icon name="success"></ui-icon></span>
      <span style="color: var(--ui-color-text-warning)"><ui-icon name="warning"></ui-icon></span>
      <span style="color: var(--ui-color-text-danger)"><ui-icon name="error"></ui-icon></span>
    `),
};

/**
 * A meaningful icon has a `label` and is announced as an image. Without one it is decorative
 * and hidden from assistive technology, which is right when text next to it says the same.
 */
export const Labelled: Story = {
  render: () =>
    row(html`
      <ui-icon name="lock" label="Locked"></ui-icon>
      <span><ui-icon name="mail"></ui-icon> Email</span>
    `),
  play: async ({ canvasElement }) => {
    const [labelled, decorative] = canvasElement.querySelectorAll('ui-icon');
    const named = labelled!.shadowRoot!.querySelector('[role="img"]');
    await expect(named).toHaveAttribute('aria-label', 'Locked');
    await expect(decorative!.shadowRoot!.querySelector('[aria-hidden="true"]')).not.toBeNull();
  },
};

/** In a button's `prefix` or `suffix` slot. The button's text names it, so the icon has no label. */
export const InButton: Story = {
  render: () =>
    row(html`
      <ui-button variant="primary"><ui-icon slot="prefix" name="save"></ui-icon>Save</ui-button>
      <ui-button>Next<ui-icon slot="suffix" name="arrow-right"></ui-icon></ui-button>
    `),
};

/** Directional icons (`flip` in `icons.json`) mirror in right-to-left layouts. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    row(html`
      <ui-icon name="arrow-right" style="font-size: 24px"></ui-icon>
      <ui-icon name="chevron-left" style="font-size: 24px"></ui-icon>
      <ui-icon name="check" style="font-size: 24px"></ui-icon>
    `),
  play: async ({ canvasElement }) => {
    const [arrow, , check] = canvasElement.querySelectorAll('ui-icon');
    await expect(getComputedStyle(svgOf(arrow!)!).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)');
    await expect(getComputedStyle(svgOf(check!)!).transform).toBe('none');
  },
};

/** `src` loads an SVG file by URL. The response is sanitised before it renders. */
export const FromUrl: Story = {
  render: () =>
    html`<ui-icon
      label="Star"
      style="font-size: 32px"
      src=${`data:image/svg+xml,${encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" onload="alert(1)"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg>',
      )}`}
    ></ui-icon>`,
  play: async ({ canvasElement }) => {
    const icon = canvasElement.querySelector('ui-icon')!;
    await waitFor(() => expect(svgOf(icon)).not.toBeNull());
    await expect(svgOf(icon)).not.toHaveAttribute('onload');
  },
};
