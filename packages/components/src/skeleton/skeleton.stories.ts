// Storybook stories for ui-skeleton (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect } from 'storybook/test';

import './define.js';
import type { UiSkeleton } from './skeleton.js';

const { args, argTypes, template } = getStorybookHelpers('ui-skeleton');

const visuallyHidden =
  'position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap';

const meta: Meta = {
  title: 'Feedback/Skeleton',
  component: 'ui-skeleton',
  args: { ...args, lines: 3 },
  argTypes,
  render: (a) => html`<div style="max-inline-size: 24rem">${template(a)}</div>`,
};
export default meta;

type Story = StoryObj;

/** Playground: change the controls. */
export const Default: Story = {};

/** `text` follows the surrounding font: a heading line and a paragraph of three lines. */
export const Text: Story = {
  render: () =>
    html`<div style="display: grid; gap: var(--ui-space-gap-sm); max-inline-size: 24rem">
      <ui-skeleton style="font: var(--ui-font-heading-md); inline-size: 50%"></ui-skeleton>
      <ui-skeleton lines="3" style="font: var(--ui-font-body-md)"></ui-skeleton>
    </div>`,
};

/** `block` for images, charts and cards; size it with CSS. */
export const Block: Story = {
  render: () =>
    html`<div style="display: grid; gap: var(--ui-space-gap-md); max-inline-size: 24rem">
      <ui-skeleton variant="block"></ui-skeleton>
      <ui-skeleton variant="block" style="block-size: 10rem"></ui-skeleton>
    </div>`,
};

/** `circle` for avatars; size it with `--ui-skeleton-size`. */
export const Circle: Story = {
  render: () =>
    html`<div style="display: flex; align-items: center; gap: var(--ui-space-gap-md)">
      <ui-skeleton variant="circle" style="--ui-skeleton-size: var(--ui-space-6)"></ui-skeleton>
      <ui-skeleton variant="circle"></ui-skeleton>
      <ui-skeleton variant="circle" style="--ui-skeleton-size: var(--ui-space-12)"></ui-skeleton>
    </div>`,
};

/**
 * A loading list: the region has `aria-busy="true"` and a visually hidden "Loading members"
 * text; the skeletons themselves are hidden from screen readers.
 */
export const LoadingRegion: Story = {
  render: () =>
    html`<section
      aria-busy="true"
      aria-labelledby="members-heading"
      style="display: grid; gap: var(--ui-space-gap-md); max-inline-size: 24rem"
    >
      <h3 id="members-heading" style="margin: 0; font: var(--ui-font-heading-sm)">Members</h3>
      <span style=${visuallyHidden}>Loading members</span>
      ${[1, 2, 3].map(
        () =>
          html`<div style="display: flex; align-items: center; gap: var(--ui-space-gap-sm)">
            <ui-skeleton variant="circle"></ui-skeleton>
            <ui-skeleton lines="2" style="flex: 1"></ui-skeleton>
          </div>`,
      )}
    </section>`,
  play: async ({ canvasElement }) => {
    const skeletons = canvasElement.querySelectorAll<UiSkeleton>('ui-skeleton');
    await expect(skeletons).toHaveLength(6);
    for (const s of skeletons) {
      await expect(s.shadowRoot!.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    }
  },
};

/** A card placeholder: block, heading line and text. */
export const Card: Story = {
  render: () =>
    html`<div
      style="display: grid; gap: var(--ui-space-gap-sm); max-inline-size: 18rem; padding: var(--ui-space-inset-md); border: var(--ui-border-width) solid var(--ui-color-border-subtle); border-radius: var(--ui-radius-surface); background: var(--ui-color-surface-raised)"
    >
      <ui-skeleton variant="block" style="block-size: 8rem"></ui-skeleton>
      <ui-skeleton style="font: var(--ui-font-heading-sm); inline-size: 70%"></ui-skeleton>
      <ui-skeleton lines="3"></ui-skeleton>
    </div>`,
};

/** Right to left: the short last line starts on the right. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<div style="display: flex; gap: var(--ui-space-gap-sm); max-inline-size: 24rem">
      <ui-skeleton variant="circle"></ui-skeleton>
      <ui-skeleton lines="3" style="flex: 1"></ui-skeleton>
    </div>`,
};
