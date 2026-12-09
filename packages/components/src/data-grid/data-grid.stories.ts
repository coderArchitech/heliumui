// Storybook stories for ui-data-grid (TDD §19, §22). Args, controls and API tables come from
// the Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import './define.js';
import type { ColumnDef, UiDataGrid } from './data-grid.js';

const { args, argTypes } = getStorybookHelpers('ui-data-grid');

interface Employee {
  id: string;
  name: string;
  team: string;
  role: string;
  salary: number;
  started: string;
  city: string;
}

const TEAMS = ['Core', 'Web', 'Data', 'Design', 'Support'];
const ROLES = ['Engineer', 'Manager', 'Designer', 'Analyst'];
const CITIES = ['Berlin', 'Lisbon', 'Toronto', 'Osaka', 'Nairobi', 'Lima'];

/** Deterministic rows (no randomness, so screenshots are stable). */
const employees = (count: number): Employee[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `e${i + 1}`,
    name: `Employee ${i + 1}`,
    team: TEAMS[i % TEAMS.length]!,
    role: ROLES[(i * 7) % ROLES.length]!,
    salary: 40_000 + ((i * 7919) % 90) * 1000,
    started: `20${10 + (i % 15)}-${String((i % 12) + 1).padStart(2, '0')}-15`,
    city: CITIES[(i * 3) % CITIES.length]!,
  }));

const money = new Intl.NumberFormat('en', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});

const columns: ColumnDef<Employee>[] = [
  { id: 'name', header: 'Name', width: 180 },
  { id: 'team', header: 'Team', width: 120 },
  { id: 'role', header: 'Role', width: 140 },
  {
    id: 'salary',
    header: 'Salary',
    width: 130,
    align: 'end',
    format: (v) => money.format(v as number),
  },
  { id: 'started', header: 'Started', width: 130 },
  { id: 'city', header: 'City', width: 140 },
];

const rows = employees(100_000);

const meta: Meta = {
  title: 'Data display/Data grid',
  component: 'ui-data-grid',
  args: { ...args, label: 'Employees' },
  argTypes,
  render: (a) => html`
    <ui-data-grid label=${a.label} .columns=${columns} .rows=${rows}></ui-data-grid>
  `,
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiDataGrid<Employee>>('ui-data-grid')!;
const dataRows = (root: HTMLElement) =>
  host(root).shadowRoot!.querySelectorAll<HTMLElement>('.rows [role="row"]');

/** Playground: 100,000 rows; only the rows in view are in the DOM. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(dataRows(canvasElement).length).toBeGreaterThan(0));
    await expect(dataRows(canvasElement).length).toBeLessThan(40);
    await expect(host(canvasElement).shadowRoot!.querySelector('[role="grid"]')).toHaveAttribute(
      'aria-rowcount',
      '100001',
    );
  },
};

/** Arrow keys, Home/End, Ctrl+Home/End and Page Up/Down move between cells; Enter activates a row. */
export const KeyboardNavigation: Story = {
  render: () => html`
    <ui-data-grid label="Employees" .columns=${columns} .rows=${rows}></ui-data-grid>
  `,
  play: async ({ canvasElement }) => {
    const grid = host(canvasElement);
    const onActivate = fn();
    grid.addEventListener('ui-row-activate', onActivate);
    const root = grid.shadowRoot!;
    const focused = () => root.activeElement as HTMLElement;
    await waitFor(() => expect(dataRows(canvasElement).length).toBeGreaterThan(0));
    await userEvent.click(root.querySelector<HTMLElement>('[role="columnheader"]')!);
    await expect(focused()).toHaveTextContent('Name');
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    await waitFor(() => expect(focused()).toHaveTextContent('Core'));
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(focused()).toHaveTextContent('Berlin'));
    await userEvent.keyboard('{Control>}{End}{/Control}');
    await waitFor(() =>
      expect(focused().closest('[role="row"]')).toHaveAttribute('aria-rowindex', '100001'),
    );
    await userEvent.keyboard('{Home}{Enter}');
    await expect(onActivate).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{Control>}{Home}{/Control}');
    await waitFor(() => expect(focused()).toHaveTextContent('Name'));
  },
};

/** Columns pinned to the start and the end stay in view while the grid scrolls sideways. */
export const PinnedColumns: Story = {
  render: () => html`
    <ui-data-grid
      label="Employees"
      style="max-inline-size: 40rem"
      .columns=${columns.map((c) =>
        c.id === 'name'
          ? { ...c, pinned: 'start' as const }
          : c.id === 'salary'
            ? { ...c, pinned: 'end' as const }
            : { ...c, width: 200 },
      )}
      .rows=${rows}
    ></ui-data-grid>
  `,
};

const wideColumns: ColumnDef<Record<string, string>>[] = Array.from({ length: 60 }, (_, c) => ({
  id: `c${c}`,
  header: c === 0 ? 'Row' : `Metric ${c}`,
  width: c === 0 ? 80 : 110,
  pinned: c === 0 ? ('start' as const) : undefined,
  accessor: (row: Record<string, string>) => (c === 0 ? row.id : `${row.id}.${c}`),
}));
const wideRows = Array.from({ length: 5000 }, (_, r) => ({ id: String(r + 1) }));

/** 60 columns: above 30 the columns are virtualised too. */
export const ManyColumns: Story = {
  render: () => html`
    <ui-data-grid label="Metrics" .columns=${wideColumns} .rows=${wideRows}></ui-data-grid>
  `,
  play: async ({ canvasElement }) => {
    const grid = canvasElement.querySelector('ui-data-grid')!;
    await waitFor(() =>
      expect(grid.shadowRoot!.querySelectorAll('[role="columnheader"]').length).toBeGreaterThan(0),
    );
    await expect(grid.shadowRoot!.querySelectorAll('[role="columnheader"]').length).toBeLessThan(
      30,
    );
    await expect(grid.shadowRoot!.querySelector('[role="grid"]')).toHaveAttribute(
      'aria-colcount',
      '60',
    );
  },
};

/** A Lit template per cell (`cell`) next to plain formatted text (`format`). */
export const CustomCells: Story = {
  render: () => html`
    <ui-data-grid
      label="Employees"
      .columns=${[
        {
          id: 'name',
          header: 'Name',
          width: 220,
          cell: (e: Employee) => html`<strong>${e.name}</strong> · ${e.role}`,
        },
        ...columns.slice(3),
      ]}
      .rows=${rows.slice(0, 200)}
    ></ui-data-grid>
  `,
};

/** A visible label from the `label` slot. */
export const WithLabel: Story = {
  render: () => html`
    <ui-data-grid .columns=${columns} .rows=${rows.slice(0, 50)}>
      <span slot="label">Team directory</span>
    </ui-data-grid>
  `,
};

/** No rows: the header stays. */
export const Empty: Story = {
  render: () => html`
    <ui-data-grid
      label="Employees"
      style="--ui-data-grid-height: 8rem"
      .columns=${columns}
      .rows=${[]}
    ></ui-data-grid>
  `,
};

/** Right to left: columns run from the right, pinned start columns stick to the right edge. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: PinnedColumns.render,
};
