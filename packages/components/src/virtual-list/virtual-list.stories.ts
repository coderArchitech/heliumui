// Storybook stories for ui-virtual-list (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';

import './define.js';
import type { UiVirtualList } from './virtual-list.js';

const { args, argTypes } = getStorybookHelpers('ui-virtual-list');

const items = Array.from({ length: 10_000 }, (_, i) => `Item ${i + 1}`);

const meta: Meta = {
  title: 'Data display/Virtual list',
  component: 'ui-virtual-list',
  args: { ...args, label: 'Items' },
  argTypes,
  render: (a) => html`
    <ui-virtual-list
      label=${a.label}
      item-size=${a['item-size'] ?? 0}
      .items=${items}
    ></ui-virtual-list>
  `,
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiVirtualList<string>>('ui-virtual-list')!;
const listItems = (root: HTMLElement) =>
  host(root).shadowRoot!.querySelectorAll<HTMLElement>('[role="listitem"]');

/** Playground: 10,000 items, only the visible ones in the DOM. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(listItems(canvasElement).length).toBeGreaterThan(0));
    await expect(listItems(canvasElement).length).toBeLessThan(40);
  },
};

/** A fixed `item-size` and a template per item. */
export const CustomItems: Story = {
  render: () => html`
    <ui-virtual-list
      label="Members"
      item-size="56"
      .items=${Array.from({ length: 5000 }, (_, i) => ({ name: `Member ${i + 1}`, id: i + 1 }))}
      .renderItem=${(m: { name: string; id: number }) =>
        html`<div><strong>${m.name}</strong><br /><small>member-${m.id}@example.com</small></div>`}
    ></ui-virtual-list>
  `,
};

/** A visible label from the `label` slot. */
export const WithLabel: Story = {
  render: () => html`
    <ui-virtual-list .items=${items}><span slot="label">All items</span></ui-virtual-list>
  `,
};

/** `scrollToIndex()` brings an item into view. */
export const ScrollToIndex: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await waitFor(() => expect(listItems(canvasElement).length).toBeGreaterThan(0));
    // Let the density's row height be measured first (a ResizeObserver callback).
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await el.updateComplete;
    el.scrollToIndex(5000, 'start');
    await waitFor(() =>
      expect(
        [...listItems(canvasElement)].some((item) => item.textContent?.trim() === 'Item 5001'),
      ).toBe(true),
    );
  },
};

/** A short list: no scrolling. */
export const Short: Story = {
  render: () => html`
    <ui-virtual-list label="Fruit" .items=${['Apple', 'Banana', 'Cherry']}></ui-virtual-list>
  `,
};

/** Right to left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
};
