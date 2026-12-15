// Storybook stories for ui-tree and ui-tree-item (TDD §22). Args, controls and API tables come
// from the Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';

import './define.js';
import type { TreeLoadChildrenDetail, UiTree, UiTreeItem } from './define.js';

const { args, argTypes } = getStorybookHelpers('ui-tree');

const folder = html`<svg
  slot="icon"
  aria-hidden="true"
  width="1em"
  height="1em"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
>
  <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
</svg>`;

const meta: Meta = {
  title: 'Data display/Tree',
  component: 'ui-tree',
  subcomponents: { 'ui-tree-item': 'ui-tree-item' },
  args: { ...args, label: 'Project files', selection: 'single' },
  argTypes,
  render: (a) => html`
    <ui-tree label=${a.label} selection=${a.selection}>
      <ui-tree-item value="src" label="src" expanded>
        ${folder}
        <ui-tree-item value="components" label="components">
          ${folder}
          <ui-tree-item value="button" label="button.ts"></ui-tree-item>
          <ui-tree-item value="input" label="input.ts"></ui-tree-item>
        </ui-tree-item>
        <ui-tree-item value="index" label="index.ts" selected></ui-tree-item>
      </ui-tree-item>
      <ui-tree-item value="docs" label="docs">
        ${folder}
        <ui-tree-item value="readme" label="README.md"></ui-tree-item>
      </ui-tree-item>
      <ui-tree-item value="archive" label="archive" disabled>${folder}</ui-tree-item>
      <ui-tree-item value="package" label="package.json"></ui-tree-item>
    </ui-tree>
  `,
};
export default meta;

type Story = StoryObj;

const tree = (root: HTMLElement) => root.querySelector<UiTree>('ui-tree')!;
const item = (root: HTMLElement, value: string) =>
  root.querySelector<UiTreeItem>(`ui-tree-item[value="${value}"]`)!;

/** Playground: single selection. ArrowRight expands, Enter selects. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    item(canvasElement, 'src').focus();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    await waitFor(() => expect(item(canvasElement, 'components').expanded).toBe(true));
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(item(canvasElement, 'button').selected).toBe(true));
  },
};

/** `selection="multiple"`: Space toggles items. */
export const Multiple: Story = {
  args: { selection: 'multiple', label: 'Files to share' },
  play: async ({ canvasElement }) => {
    item(canvasElement, 'src').focus();
    await userEvent.keyboard('{End} ');
    await waitFor(() => expect(item(canvasElement, 'package').selected).toBe(true));
  },
};

/** No `selection`: rows only expand and collapse (navigation trees, outlines). */
export const NoSelection: Story = {
  args: { selection: 'none', label: 'Outline' },
};

/** `lazy` items load their children on first expand (`ui-load-children`), busy meanwhile. */
export const LazyChildren: Story = {
  render: () => {
    const load = (event: Event) => {
      const target = event.target as UiTreeItem;
      const done = new Promise<void>((resolve) =>
        setTimeout(() => {
          for (const name of ['Frankfurt', 'Dublin', 'Stockholm']) {
            const child = document.createElement('ui-tree-item');
            child.label = `${target.label} ${name}`;
            child.value = `${target.value}-${name.toLowerCase()}`;
            target.append(child);
          }
          resolve();
        }, 600),
      );
      (event as CustomEvent<TreeLoadChildrenDetail>).detail.waitUntil(done);
    };
    return html`
      <ui-tree label="Regions" @ui-load-children=${load}>
        <ui-tree-item value="eu" label="Europe" lazy></ui-tree-item>
        <ui-tree-item value="us" label="Americas" lazy></ui-tree-item>
      </ui-tree>
    `;
  },
  play: async ({ canvasElement }) => {
    const eu = item(canvasElement, 'eu');
    eu.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(eu.loading).toBe(true));
    await waitFor(() => expect(eu.items.length).toBe(3), { timeout: 3000 });
    await waitFor(() => expect(eu.loading).toBe(false));
  },
};

/** A visible label from the `label` slot; item names from their `label` slot. */
export const WithLabel: Story = {
  render: () => html`
    <ui-tree selection="single">
      <span slot="label">Teams</span>
      <ui-tree-item value="eng" expanded>
        <span slot="label"><strong>Engineering</strong> (3)</span>
        <ui-tree-item value="web" label="Web"></ui-tree-item>
        <ui-tree-item value="platform" label="Platform"></ui-tree-item>
        <ui-tree-item value="data" label="Data"></ui-tree-item>
      </ui-tree-item>
      <ui-tree-item value="sales" label="Sales"></ui-tree-item>
    </ui-tree>
  `,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(tree(canvasElement).visibleItems.length).toBe(5));
  },
};

/** Right to left: ArrowLeft expands, the chevrons point left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
};
