// Storybook stories for ui-avatar-group (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect } from 'storybook/test';

import '../avatar/define.js';
import './define.js';

/** A drawn portrait as a data URL, so stories download nothing and stay deterministic. */
const portrait =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#5b7db1"/><circle cx="32" cy="25" r="12" fill="#f2d4b8"/><path d="M10 64a22 22 0 0 1 44 0z" fill="#2f3e57"/></svg>',
  );

const { args, argTypes, template } = getStorybookHelpers('ui-avatar-group');

const NAMES = [
  'Ada Lovelace',
  'Grace Hopper',
  'Alan Turing',
  'Edsger Dijkstra',
  'Barbara Liskov',
  'Ken Thompson',
];
const avatars = (names = NAMES) =>
  names.map((name, i) =>
    i === 1
      ? html`<ui-avatar src=${portrait} label=${name}></ui-avatar>`
      : html`<ui-avatar label=${name}></ui-avatar>`,
  );

const meta: Meta = {
  title: 'Data display/Avatar group',
  component: 'ui-avatar-group',
  args: { ...args, label: 'Project members', max: 4 },
  argTypes,
  render: (a) => template(a, html`${avatars()}`),
};
export default meta;

type Story = StoryObj;

/** Playground: change the controls. */
export const Default: Story = {};

/** Without `max` every avatar shows. */
export const AllAvatars: Story = {
  render: () =>
    html`<ui-avatar-group label="Reviewers">${avatars(NAMES.slice(0, 4))}</ui-avatar-group>`,
};

/** With `max`, the rest are counted as "+N"; hidden avatars are not read by screen readers. */
export const Overflow: Story = {
  render: () =>
    html`<ui-avatar-group label="Project members" max="3">${avatars()}</ui-avatar-group>`,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('ui-avatar-group')!;
    const group = host.shadowRoot!.querySelector('[role="group"]')!;
    await expect(group).toHaveAttribute('aria-label', 'Project members');
    await expect(host.shadowRoot!.querySelector('[part="count"]')).toHaveTextContent('+3');
    const [, , third, fourth] = host.querySelectorAll('ui-avatar');
    await expect(third).toBeVisible();
    await expect(fourth).not.toBeVisible();
  },
};

/** Sizes `sm`, `md` (the default) and `lg` set the avatars and the count. */
export const Sizes: Story = {
  render: () =>
    html`<div style="display: grid; justify-items: start; gap: var(--ui-space-gap-md)">
      ${(['sm', 'md', 'lg'] as const).map(
        (size) =>
          html`<ui-avatar-group label=${`Members, ${size}`} size=${size} max="3"
            >${avatars()}</ui-avatar-group
          >`,
      )}
    </div>`,
};

/** On a raised surface, match the ring to the surface with `--ui-avatar-group-ring-color`. */
export const RingColor: Story = {
  render: () =>
    html`<div
      style="padding: var(--ui-space-inset-md); background: var(--ui-color-surface-sunken); color: var(--ui-color-text-default)"
    >
      <ui-avatar-group
        label="Owners"
        max="2"
        style="--ui-avatar-group-ring-color: var(--ui-color-surface-sunken)"
        >${avatars(NAMES.slice(0, 4))}</ui-avatar-group
      >
    </div>`,
};

/** Right to left: avatars run from the right, the count comes last. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<ui-avatar-group label="أعضاء المشروع" max="3"
      >${avatars(['علي حسن', 'ليلى', 'سارة', 'يوسف', 'مريم'])}</ui-avatar-group
    >`,
};
