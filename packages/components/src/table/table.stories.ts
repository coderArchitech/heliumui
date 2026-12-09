// Storybook stories for ui-table (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import './define.js';
import type { TableColumn, TableRow, UiTable } from './table.js';

const { args, argTypes } = getStorybookHelpers('ui-table');

const columns: TableColumn[] = [
  { id: 'name', header: 'Name', sortable: true },
  { id: 'email', header: 'Email' },
  { id: 'role', header: 'Role', sortable: true },
  { id: 'seats', header: 'Seats', sortable: true, align: 'end' },
];

const rows: TableRow[] = [
  { id: '1', name: 'Ada Lovelace', email: 'ada@example.com', role: 'Admin', seats: 12 },
  { id: '2', name: 'Grace Hopper', email: 'grace@example.com', role: 'Editor', seats: 3 },
  { id: '3', name: 'Alan Turing', email: 'alan@example.com', role: 'Viewer', seats: 100 },
  { id: '4', name: 'Katherine Johnson', email: 'katherine@example.com', role: 'Editor', seats: 7 },
];

const meta: Meta = {
  title: 'Data display/Table',
  component: 'ui-table',
  args: { ...args, label: 'Members' },
  argTypes,
  render: (a) => html`
    <ui-table
      label=${a.label}
      selection=${a.selection ?? 'none'}
      sort-column=${a['sort-column'] ?? ''}
      .columns=${columns}
      .rows=${rows}
    ></ui-table>
  `,
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiTable>('ui-table')!;
const shadow = (root: HTMLElement) => host(root).shadowRoot!;

/** Playground: change the controls. */
export const Default: Story = {};

/** Sorted by a column: the header shows the order (`aria-sort`). */
export const Sorted: Story = {
  args: { 'sort-column': 'seats' },
};

/** `selection="multiple"`: a checkbox per row and "select all". */
export const MultipleSelection: Story = {
  args: { selection: 'multiple', onSelect: fn() },
  render: (a) => html`
    <ui-table
      label="Members"
      selection="multiple"
      .selected=${['2']}
      .columns=${columns}
      .rows=${rows}
      @ui-selection-change=${a.onSelect as () => void}
    ></ui-table>
  `,
  play: async ({ args, canvasElement }) => {
    const box = shadow(canvasElement).querySelector<HTMLInputElement>(
      'input[aria-label="Select Alan Turing"]',
    )!;
    await userEvent.click(box);
    await expect(host(canvasElement).selected).toEqual(['2', '3']);
    await expect(args.onSelect).toHaveBeenCalledOnce();
  },
};

/** `selection="single"`: a radio button per row. */
export const SingleSelection: Story = {
  render: () => html`
    <ui-table
      label="Members"
      selection="single"
      .selected=${['1']}
      .columns=${columns}
      .rows=${rows}
    ></ui-table>
  `,
};

/** A capped height scrolls the rows under a sticky header. */
export const StickyHeader: Story = {
  render: () => html`
    <ui-table
      label="Members"
      style="--ui-table-max-height: 200px"
      .columns=${columns}
      .rows=${Array.from({ length: 30 }, (_, i) => ({ ...rows[i % 4], id: String(i) }))}
    ></ui-table>
  `,
};

/** A visible caption from the `label` slot. */
export const WithCaption: Story = {
  render: () => html`
    <ui-table .columns=${columns} .rows=${rows}
      ><span slot="label">Workspace members</span></ui-table
    >
  `,
};

/** Headers sort on click; `ui-sort-change` fires on user actions only. */
export const SortInteraction: Story = {
  args: { onSort: fn() },
  render: (a) => html`
    <ui-table
      label="Members"
      .columns=${columns}
      .rows=${rows}
      @ui-sort-change=${a.onSort as () => void}
    ></ui-table>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    const button = shadow(canvasElement).querySelector<HTMLButtonElement>('th button')!;
    await userEvent.click(button);
    await userEvent.click(button);
    await expect(el.sortDirection).toBe('descending');
    await expect(args.onSort).toHaveBeenCalledTimes(2);
    el.sortColumn = 'seats'; // from code: no event
    await el.updateComplete;
    await expect(args.onSort).toHaveBeenCalledTimes(2);
  },
};

/** Right to left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  args: { selection: 'multiple' },
};
