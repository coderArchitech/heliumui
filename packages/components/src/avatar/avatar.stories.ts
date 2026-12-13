// Storybook stories for ui-avatar (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';

import './define.js';
import type { UiAvatar } from './avatar.js';

const { args, argTypes, template } = getStorybookHelpers('ui-avatar');

/** A drawn portrait as a data URL, so stories download nothing and stay deterministic. */
const portrait =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#5b7db1"/><circle cx="32" cy="25" r="12" fill="#f2d4b8"/><path d="M10 64a22 22 0 0 1 44 0z" fill="#2f3e57"/></svg>',
  );

const meta: Meta = {
  title: 'Data display/Avatar',
  component: 'ui-avatar',
  args: { ...args, label: 'Ada Lovelace' },
  argTypes,
  render: (a) => template(a),
};
export default meta;

type Story = StoryObj;

const row = 'display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-gap-md)';
const nameRow = 'display: flex; align-items: center; gap: var(--ui-space-gap-sm)';

/** Playground: change the controls. */
export const Default: Story = {};

/** Sizes `sm`, `md` (the default) and `lg`. */
export const Sizes: Story = {
  render: () =>
    html`<div style=${row}>
      <ui-avatar size="sm" label="Ada Lovelace"></ui-avatar>
      <ui-avatar size="md" label="Ada Lovelace"></ui-avatar>
      <ui-avatar size="lg" label="Ada Lovelace"></ui-avatar>
      <ui-avatar size="sm" src=${portrait} label="Grace Hopper"></ui-avatar>
      <ui-avatar size="md" src=${portrait} label="Grace Hopper"></ui-avatar>
      <ui-avatar size="lg" src=${portrait} label="Grace Hopper"></ui-avatar>
    </div>`,
};

/** `circle` (the default) for people, `square` for organisations and teams. */
export const Shapes: Story = {
  render: () =>
    html`<div style=${row}>
      <ui-avatar size="lg" label="Ada Lovelace"></ui-avatar>
      <ui-avatar size="lg" shape="square" label="Acme Corporation"></ui-avatar>
      <ui-avatar size="lg" shape="square" src=${portrait} label="Design team"></ui-avatar>
    </div>`,
};

/**
 * What shows: the image; else initials from `initials` or `label`; else the `icon` slot; else
 * a person glyph. A broken image falls back the same way.
 */
export const Fallbacks: Story = {
  render: () =>
    html`<div style=${row}>
      <ui-avatar size="lg" src=${portrait} label="Image"></ui-avatar>
      <ui-avatar size="lg" label="Grace Hopper"></ui-avatar>
      <ui-avatar size="lg" label="Grace Hopper" initials="GMH"></ui-avatar>
      <ui-avatar size="lg" src="data:image/png;base64,broken" label="Broken Image"></ui-avatar>
      <ui-avatar size="lg" label="Unknown user" initials=""></ui-avatar>
      <ui-avatar size="lg" shape="square" label="Shared mailbox" initials="">
        <svg
          slot="icon"
          viewBox="0 0 24 24"
          width="1em"
          height="1em"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      </ui-avatar>
    </div>`,
  play: async ({ canvasElement }) => {
    const [, , , broken] = canvasElement.querySelectorAll<UiAvatar>('ui-avatar');
    await waitFor(() =>
      expect(broken!.shadowRoot!.querySelector('.initials')).toHaveTextContent('BI'),
    );
  },
};

/** Next to a visible name, leave `label` unset: the avatar is decorative and not read twice. */
export const NextToName: Story = {
  render: () =>
    html`<div style="display: grid; gap: var(--ui-space-gap-sm)">
      <div style=${nameRow}>
        <ui-avatar size="sm" src=${portrait}></ui-avatar><span>Grace Hopper</span>
      </div>
      <div style=${nameRow}>
        <ui-avatar size="sm" initials="AL"></ui-avatar><span>Ada Lovelace</span>
      </div>
    </div>`,
  play: async ({ canvasElement }) => {
    for (const avatar of canvasElement.querySelectorAll<UiAvatar>('ui-avatar')) {
      await expect(avatar.shadowRoot!.querySelector('[aria-hidden="true"]')).not.toBeNull();
    }
  },
};

/** Right to left: initials keep their reading order. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<div style=${row}>
      <ui-avatar size="lg" label="علي حسن"></ui-avatar>
      <ui-avatar size="lg" label="ليلى"></ui-avatar>
      <ui-avatar size="lg" src=${portrait} label="سارة"></ui-avatar>
    </div>`,
};
