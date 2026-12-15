// Pattern recipe: a filter bar (TDD §22, PRD "Patterns"). Search, a few quick filters, the
// active filters as removable tags with "Clear all", and the result count announced politely.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';

import '../../../../packages/components/src/input/define.js';
import '../../../../packages/components/src/segmented-control/define.js';
import '../../../../packages/components/src/select/define.js';
import '../../../../packages/components/src/tag/define.js';
import type { UiTag } from '../../../../packages/components/src/tag/tag.js';
import { h1, muted, pageHeader, panel, parameters, shell } from './shared.ts';

const meta: Meta = {
  title: 'Patterns/Filter bar',
  tags: ['!autodocs'],
  parameters,
};
export default meta;

type Story = StoryObj;

const ACTIVE = ['Status: Pending', 'Channel: Web shop', 'Total over €100'];

/** Removes a tag, moves focus to the next one (or "Clear all") and updates the count. */
const onRemove = (event: Event) => {
  const tag = event.target as UiTag;
  const bar = tag.closest('[data-testid="filters"]')!;
  const tags = [...bar.querySelectorAll<UiTag>('ui-tag')];
  const next = tags[tags.indexOf(tag) + 1] ?? tags[tags.indexOf(tag) - 1];
  tag.remove();
  const left = tags.length - 1;
  bar.querySelector('[data-testid="count"]')!.textContent = `${left * 14 + 6} orders`;
  (next ?? bar.querySelector<HTMLElement>('[data-testid="clear"]'))?.focus();
};

const bar = html`
  <section aria-label="Filters" data-testid="filters" style=${panel}>
    <ui-stack gap="md">
      <ui-stack direction="row" wrap>
        <ui-input
          type="search"
          label="Search"
          placeholder="Order number, customer or email"
          clearable
          style="flex: 1 1 18rem"
        ></ui-input>
        <ui-select label="Channel" value="web" style="flex: 0 1 11rem">
          <ui-option value="all">All channels</ui-option>
          <ui-option value="web">Web shop</ui-option>
          <ui-option value="store">Retail store</ui-option>
          <ui-option value="phone">Phone</ui-option>
        </ui-select>
        <ui-segmented-control label="Period" value="week">
          <ui-segment label="Today" value="today"></ui-segment>
          <ui-segment label="Week" value="week"></ui-segment>
          <ui-segment label="Month" value="month"></ui-segment>
        </ui-segmented-control>
      </ui-stack>
      <ui-stack direction="row" wrap gap="sm" align="center" @ui-remove=${onRemove}>
        <span style=${muted}>Active filters:</span>
        ${ACTIVE.map((f) => html`<ui-tag removable>${f}</ui-tag>`)}
        <ui-button data-testid="clear" variant="ghost" size="sm">Clear all</ui-button>
      </ui-stack>
      <p role="status" data-testid="count" style=${muted}>48 orders</p>
    </ui-stack>
  </section>
`;

/** The bar above a list, with three active filters. */
export const Default: Story = {
  render: () =>
    shell(
      'orders',
      html`<ui-stack gap="lg">
        ${pageHeader(
          [{ label: 'Home', href: '#dashboard' }, { label: 'Orders' }],
          'Orders',
          'Narrow the list down with search and filters.',
        )}
        ${bar}
      </ui-stack>`,
    ),
  play: async ({ canvasElement }) => {
    const tags = () => [...canvasElement.querySelectorAll<UiTag>('ui-tag')];
    await expect(tags()).toHaveLength(3);
    const remove = await waitFor(() =>
      tags()[0]!.shadowRoot!.querySelector<HTMLElement>('[part~="icon"]')!,
    );
    await userEvent.click(remove);
    await expect(tags()).toHaveLength(2);
    await expect(canvasElement.querySelector('[data-testid="count"]')).toHaveTextContent(
      '34 orders',
    );
  },
};

/** On its own, without the page frame: the bar wraps on narrow screens. */
export const Standalone: Story = {
  render: () =>
    html`<div style="padding: var(--ui-space-inset-lg)">
      <ui-stack gap="md">
        <h1 style=${h1}>Filters</h1>
        ${bar}
      </ui-stack>
    </div>`,
};
