// Pattern recipe: a CRUD list page (TDD §22, PRD "Patterns"). Page header with the create
// action, a filter bar, a selectable table with row actions, a bulk-action bar and pagination.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';

import '../../../../packages/components/src/badge/define.js';
import '../../../../packages/components/src/input/define.js';
import '../../../../packages/components/src/pagination/define.js';
import '../../../../packages/components/src/select/define.js';
import '../../../../packages/components/src/table/define.js';
import type {
  TableColumn,
  TableRow,
  UiTable,
} from '../../../../packages/components/src/table/table.js';
import { pageHeader, panel, parameters, shell } from './shared.ts';

const meta: Meta = {
  title: 'Patterns/CRUD list',
  tags: ['!autodocs'],
  parameters,
};
export default meta;

type Story = StoryObj;

const STATUS: Record<string, 'neutral' | 'info' | 'success' | 'warning' | 'danger'> = {
  Pending: 'warning',
  Paid: 'info',
  Shipped: 'success',
  Cancelled: 'danger',
};

const rows: TableRow[] = [
  { id: '1042', customer: 'Ada Lovelace', date: '2026-12-14', status: 'Pending', total: 249.0 },
  { id: '1041', customer: 'Grace Hopper', date: '2026-12-14', status: 'Paid', total: 1280.5 },
  { id: '1040', customer: 'Alan Turing', date: '2026-12-13', status: 'Shipped', total: 89.9 },
  { id: '1039', customer: 'Katherine Johnson', date: '2026-12-12', status: 'Shipped', total: 412 },
  { id: '1038', customer: 'Margaret Hamilton', date: '2026-12-12', status: 'Cancelled', total: 56 },
  { id: '1037', customer: 'Edsger Dijkstra', date: '2026-12-11', status: 'Paid', total: 730.25 },
  { id: '1036', customer: 'Barbara Liskov', date: '2026-12-10', status: 'Shipped', total: 99 },
  { id: '1035', customer: 'Donald Knuth', date: '2026-12-09', status: 'Pending', total: 1500 },
];

const money = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' });

const columns: TableColumn[] = [
  { id: 'id', header: 'Order', sortable: true, format: (v) => `#${String(v)}` },
  { id: 'customer', header: 'Customer', sortable: true },
  { id: 'date', header: 'Date', sortable: true },
  {
    id: 'status',
    header: 'Status',
    cell: (row) =>
      html`<ui-badge variant=${STATUS[row.status as string] ?? 'neutral'}
        >${row.status as string}</ui-badge
      >`,
  },
  {
    id: 'total',
    header: 'Total',
    sortable: true,
    align: 'end',
    format: (v) => money.format(v as number),
  },
];

const filters = html`
  <ui-stack direction="row" wrap>
    <ui-input
      type="search"
      label="Search orders"
      placeholder="Order number or customer"
      clearable
      style="flex: 1 1 16rem"
    ></ui-input>
    <ui-select label="Status" value="all" style="flex: 0 1 12rem">
      <ui-option value="all">All statuses</ui-option>
      ${Object.keys(STATUS).map((s) => html`<ui-option value=${s.toLowerCase()}>${s}</ui-option>`)}
    </ui-select>
  </ui-stack>
`;

const page = (selected: string[] = []) =>
  shell(
    'orders',
    html`
      <ui-stack gap="lg">
        ${pageHeader(
          [{ label: 'Home', href: '#dashboard' }, { label: 'Orders' }],
          'Orders',
          'Track, filter and fulfil customer orders.',
          html`<ui-button>Export</ui-button>
            <ui-button variant="primary">
              <ui-icon slot="prefix" name="plus"></ui-icon>New order
            </ui-button>`,
        )}
        <section aria-label="Orders list" style=${panel}>
          <ui-stack gap="md">
            ${filters}
            <ui-stack
              data-testid="bulk"
              direction="row"
              align="center"
              justify="between"
              ?hidden=${selected.length === 0}
              style="padding: var(--ui-space-inset-sm); border-radius: var(--ui-radius-control); background: var(--ui-color-selection-bg); color: var(--ui-color-selection-fg)"
            >
              <span>${selected.length} selected</span>
              <ui-stack direction="row" gap="sm">
                <ui-button size="sm">Mark as shipped</ui-button>
                <ui-button size="sm" variant="danger">Cancel orders</ui-button>
              </ui-stack>
            </ui-stack>
            <ui-table
              label="Orders"
              selection="multiple"
              sort-column="date"
              sort-direction="descending"
              .columns=${columns}
              .rows=${rows}
              .selected=${selected}
              @ui-selection-change=${(e: CustomEvent<{ selected: string[] }>) => {
                const bar = (e.target as HTMLElement)
                  .closest('section')!
                  .querySelector<HTMLElement>('[data-testid="bulk"]')!;
                bar.hidden = e.detail.selected.length === 0;
                bar.querySelector('span')!.textContent = `${e.detail.selected.length} selected`;
              }}
            ></ui-table>
            <ui-pagination total="248" page="1" page-size="8"></ui-pagination>
          </ui-stack>
        </section>
      </ui-stack>
    `,
  );

/** The list with nothing selected. */
export const Default: Story = {
  render: () => page(),
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector<UiTable>('ui-table')!;
    await waitFor(() => expect(table.shadowRoot!.querySelectorAll('tbody tr')).toHaveLength(8));
    await expect(canvasElement.querySelector('[data-testid="bulk"]')).not.toBeVisible();
  },
};

/** Selecting rows shows the bulk actions above the table. */
export const WithSelection: Story = {
  render: () => page(['1042', '1035']),
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector<UiTable>('ui-table')!;
    const bulk = canvasElement.querySelector<HTMLElement>('[data-testid="bulk"]')!;
    await expect(bulk).toBeVisible();
    const box = await waitFor(() =>
      table.shadowRoot!.querySelector<HTMLInputElement>('input[aria-label="Select #1041"]')!,
    );
    await userEvent.click(box);
    await expect(bulk).toHaveTextContent('3 selected');
  },
};
