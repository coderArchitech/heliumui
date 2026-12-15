// Pattern recipes: empty, error and loading pages (TDD §22, PRD "Patterns"). The same Orders
// page in its three non-data states, so the frame and header stay put while the content area
// changes: an empty state with the first action, an error with a retry, and skeletons shaped
// like the content with the region marked busy.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect } from 'storybook/test';

import '../../../../packages/components/src/alert/define.js';
import '../../../../packages/components/src/empty-state/define.js';
import '../../../../packages/components/src/skeleton/define.js';
import '../../../../packages/components/src/spinner/define.js';
import { pageHeader, panel, parameters, shell } from './shared.ts';

const meta: Meta = {
  title: 'Patterns/Empty, error and loading pages',
  tags: ['!autodocs'],
  parameters,
};
export default meta;

type Story = StoryObj;

/** A decorative illustration drawn with `currentColor`. */
const boxIcon = html`<svg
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
  <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" />
  <path d="m3 8 9 5 9-5M12 13v8" />
</svg>`;

const ordersPage = (content: unknown, busy = false) =>
  shell(
    'orders',
    html`<ui-stack gap="lg">
      ${pageHeader(
        [{ label: 'Home', href: '#dashboard' }, { label: 'Orders' }],
        'Orders',
        'Track, filter and fulfil customer orders.',
        html`<ui-button variant="primary">New order</ui-button>`,
      )}
      <section aria-label="Orders list" aria-busy=${busy ? 'true' : 'false'} style=${panel}>
        ${content}
      </section>
    </ui-stack>`,
  );

/** No data yet: explain what goes here and offer the first action. */
export const Empty: Story = {
  render: () =>
    ordersPage(html`
      <ui-empty-state label="No orders yet" size="lg">
        ${boxIcon} Orders from your shop and from the team appear here.
        <ui-button slot="actions" variant="primary">Create an order</ui-button>
        <ui-button slot="actions">Import orders</ui-button>
      </ui-empty-state>
    `),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('ui-empty-state')).toBeVisible();
  },
};

/** Loading failed: say what happened and what to do, keep the page usable. */
export const LoadFailed: Story = {
  render: () =>
    ordersPage(html`
      <ui-stack gap="lg">
        <ui-alert variant="danger" label="Orders could not be loaded">
          The server did not respond. Your data is safe; try again in a moment.
          <ui-button slot="actions" size="sm">Try again</ui-button>
        </ui-alert>
        <ui-empty-state label="Nothing to show" size="md">
          ${boxIcon} The list appears here once it loads.
        </ui-empty-state>
      </ui-stack>
    `),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('ui-alert')).toBeVisible();
  },
};

const row = html`<ui-stack direction="row" align="center">
  <ui-skeleton variant="circle" style="inline-size: 2rem; block-size: 2rem"></ui-skeleton>
  <ui-stack gap="sm" style="flex: 1">
    <ui-skeleton style="inline-size: 40%"></ui-skeleton>
    <ui-skeleton style="inline-size: 70%"></ui-skeleton>
  </ui-stack>
  <ui-skeleton style="inline-size: 5rem"></ui-skeleton>
</ui-stack>`;

/**
 * Loading: skeletons shaped like the list, the region marked `aria-busy`, and one spinner
 * with a label for screen readers.
 */
export const Loading: Story = {
  render: () =>
    ordersPage(
      html`<ui-stack gap="md">
        <ui-stack direction="row" align="center" gap="sm">
          <ui-spinner size="sm" label="Loading orders"></ui-spinner>
          <span style="font: var(--ui-font-body-md); color: var(--ui-color-text-muted)"
            >Loading orders…</span
          >
        </ui-stack>
        ${row}${row}${row}${row}
      </ui-stack>`,
      true,
    ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('section')).toHaveAttribute('aria-busy', 'true');
  },
};
