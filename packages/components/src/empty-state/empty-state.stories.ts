// Storybook stories for ui-empty-state (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import './define.js';

const { args, argTypes, template } = getStorybookHelpers('ui-empty-state');

/** A decorative inbox icon drawn with `currentColor`, 1em square. */
const inbox = html`<svg
  slot="icon"
  aria-hidden="true"
  width="1em"
  height="1em"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.5"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M22 12h-6l-2 3h-4l-2-3H2" />
  <path
    d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"
  />
</svg>`;

const search = html`<svg
  slot="icon"
  aria-hidden="true"
  width="1em"
  height="1em"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.5"
  stroke-linecap="round"
>
  <circle cx="11" cy="11" r="7" />
  <path d="m20 20-4-4" />
</svg>`;

const button = (text: string, variant = 'secondary', onClick?: () => void) =>
  html`<button
    slot="actions"
    @click=${onClick}
    style="min-block-size: var(--ui-control-height-md); padding-inline: var(--ui-space-inline-md); border: var(--ui-border-width) solid var(--ui-color-action-secondary-border); border-radius: var(--ui-radius-control); background: var(--ui-color-action-${variant}-bg); color: var(--ui-color-action-${variant}-fg); font: var(--ui-font-label-md)"
  >
    ${text}
  </button>`;

const meta: Meta = {
  title: 'Feedback/Empty state',
  component: 'ui-empty-state',
  args: { ...args, label: 'No invoices yet' },
  argTypes,
  render: (a) =>
    template(
      a,
      html`${inbox} Invoices you create or import appear here.
      ${button('Create invoice', 'primary')}${button('Import')}`,
    ),
};
export default meta;

type Story = StoryObj;

/** Playground: change the controls. */
export const Default: Story = {};

/** A slotted heading for page-level empty states, so it appears in the heading outline. */
export const WithHeading: Story = {
  render: () =>
    html`<ui-empty-state>
      ${search}
      <h2 slot="label">No results for “acme ltd”</h2>
      Check the spelling or clear the filters to see all customers. ${button('Clear filters')}
    </ui-empty-state>`,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2 })).toHaveTextContent('No results');
  },
};

/** Sizes: `sm` inside a table or panel, `md` (the default) for a section, `lg` for a page. */
export const Sizes: Story = {
  render: () =>
    html`<div style="display: grid; gap: var(--ui-space-gap-lg)">
      ${(['sm', 'md', 'lg'] as const).map(
        (size) =>
          html`<ui-empty-state size=${size} label=${`Nothing here (${size})`}>
            ${inbox} New items appear here. ${button('Add item')}
          </ui-empty-state>`,
      )}
    </div>`,
};

/** Only the sections with content are rendered: a title alone, or a message alone. */
export const Minimal: Story = {
  render: () =>
    html`<div style="display: grid; gap: var(--ui-space-gap-lg)">
      <ui-empty-state size="sm" label="No comments"></ui-empty-state>
      <ui-empty-state size="sm">You have no notifications.</ui-empty-state>
    </div>`,
};

/** Actions are the app's own buttons and links; the empty state only lays them out. */
export const Actions: Story = {
  args: { onCreate: fn() },
  render: ({ onCreate }) =>
    html`<ui-empty-state label="No projects">
      ${inbox} Projects group your tasks and files.
      ${button('Create project', 'primary', onCreate as () => void)}
      <a slot="actions" href="#learn" style="align-self: center; color: var(--ui-color-text-link)"
        >Learn about projects</a
      >
    </ui-empty-state>`,
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Create project' }));
    await expect(args.onCreate).toHaveBeenCalledOnce();
  },
};

/** Inside a bordered panel, as a table or list shows it when it has no rows. */
export const InPanel: Story = {
  render: () =>
    html`<div
      style="max-inline-size: 28rem; border: var(--ui-border-width) solid var(--ui-color-border-subtle); border-radius: var(--ui-radius-surface); background: var(--ui-color-surface-raised)"
    >
      <ui-empty-state size="sm" label="No members match">
        ${search} Try a different name or email address.
      </ui-empty-state>
    </div>`,
};

/** Right to left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<ui-empty-state label="لا توجد فواتير بعد">
      ${inbox} ستظهر هنا الفواتير التي تنشئها أو تستوردها.
      ${button('إنشاء فاتورة', 'primary')}${button('استيراد')}
    </ui-empty-state>`,
};
