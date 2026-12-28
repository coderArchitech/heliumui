// Storybook stories for ui-data-grid (TDD §19, §22). Args, controls and API tables come from
// the Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import './define.js';
import '../button/define.js';
import type { ColumnDef, ServerDataSource, UiDataGrid } from './data-grid.js';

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
/** Queries inside the grid's shadow root. */
const inGrid = (root: HTMLElement) => within(host(root).shadowRoot as unknown as HTMLElement);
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
    // Tab into the grid: the tab stop starts on the first header cell.
    root.querySelector<HTMLElement>('[tabindex="0"]')!.focus();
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

/** Click a header (or press Enter on it) to sort; Shift+click adds a column to the sort. */
export const Sorting: Story = {
  render: () => html`
    <ui-data-grid
      label="Employees"
      .columns=${columns.map((c) => (c.id === 'city' ? { ...c, sortable: false } : c))}
      .rows=${rows.slice(0, 1000)}
      .sort=${[{ id: 'team', direction: 'asc' }]}
    ></ui-data-grid>
  `,
  play: async ({ canvasElement }) => {
    const grid = host(canvasElement);
    const canvas = inGrid(canvasElement);
    const onSort = fn();
    grid.addEventListener('ui-sort-change', onSort);
    const salary = await canvas.findByRole('button', { name: 'Salary' });
    await userEvent.click(salary);
    await expect(onSort).toHaveBeenCalledTimes(1);
    await expect(salary.closest('[role="columnheader"]')).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(salary);
    await expect(salary.closest('[role="columnheader"]')).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    await expect(grid.sort).toEqual([{ id: 'salary', direction: 'desc' }]);
    // Setting the sort from code fires nothing.
    grid.sort = [{ id: 'name', direction: 'asc' }];
    await grid.updateComplete;
    await expect(onSort).toHaveBeenCalledTimes(2);
  },
};

/** `selection="multiple"`: a checkbox per row, "select all" in the header; Space and Ctrl+A from the keyboard. */
export const Selection: Story = {
  render: () => html`
    <ui-data-grid
      label="Employees"
      selection="multiple"
      .columns=${columns}
      .rows=${rows.slice(0, 1000)}
      .selected=${['e2', 'e3']}
    ></ui-data-grid>
  `,
  play: async ({ canvasElement }) => {
    const grid = host(canvasElement);
    const canvas = inGrid(canvasElement);
    const onSelect = fn();
    grid.addEventListener('ui-selection-change', onSelect);
    await userEvent.click(await canvas.findByRole('checkbox', { name: 'Select Employee 1' }));
    await expect(onSelect).toHaveBeenCalledTimes(1);
    await expect(grid.selected).toEqual(['e2', 'e3', 'e1']);
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select all rows' }));
    await expect(grid.selected).toHaveLength(1000);
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Select all rows' }));
    await expect(grid.selected).toEqual([]);
    // Space on a cell toggles its row.
    const cell = grid.shadowRoot!.querySelector<HTMLElement>('[data-r="1"] > [data-c="1"]')!;
    cell.focus();
    await userEvent.keyboard(' ');
    await expect(grid.selected).toEqual(['e1']);
  },
};

/** `selection="single"`: a radio button per row. */
export const SingleSelection: Story = {
  render: () => html`
    <ui-data-grid
      label="Employees"
      selection="single"
      .columns=${columns}
      .rows=${rows.slice(0, 1000)}
      .selected=${['e1']}
    ></ui-data-grid>
  `,
};

/**
 * `filter` on a column adds a control to the filter row (loaded on demand): `text`, `number`
 * and `date` ranges, or `set` (one of the column's values). Enter or F2 edits a filter cell,
 * Escape goes back to the grid.
 */
export const Filtering: Story = {
  render: () => html`
    <ui-data-grid
      label="Employees"
      .columns=${columns.map((c) => ({
        ...c,
        filter: ({ name: 'text', team: 'set', salary: 'number', started: 'date' } as const)[
          c.id as 'name'
        ],
      }))}
      .rows=${rows.slice(0, 5000)}
    ></ui-data-grid>
  `,
  play: async ({ canvasElement }) => {
    const grid = host(canvasElement);
    const canvas = inGrid(canvasElement);
    const onFilter = fn();
    grid.addEventListener('ui-filter-change', onFilter);
    const team = await canvas.findByRole('combobox', { name: 'Filter Team' });
    await userEvent.selectOptions(team, within(team).getByRole('option', { name: 'Data' }));
    await expect(onFilter).toHaveBeenCalledTimes(1);
    await expect(grid.filters).toEqual([{ id: 'team', type: 'set', values: ['Data'] }]);
    await waitFor(() =>
      expect(grid.shadowRoot!.querySelector('[role="grid"]')).toHaveAttribute(
        'aria-rowcount',
        '1002',
      ),
    );
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Filter Name' }), 'Employee 13');
    await waitFor(() => expect(dataRows(canvasElement).length).toBeLessThan(20));
    // Escape leaves the control for its cell; the arrow keys move through the grid again.
    await userEvent.keyboard('{Escape}{ArrowDown}');
    await waitFor(() =>
      expect(
        (grid.shadowRoot!.activeElement as HTMLElement).closest('[role="row"]'),
      ).toHaveAttribute('aria-rowindex', '3'),
    );
  },
};

/**
 * `resizable`: drag the edge of a header, or press Alt+ArrowLeft or Alt+ArrowRight on it. The
 * widths are in `columnWidths`; `ui-column-resize` reports each change.
 */
export const ResizableColumns: Story = {
  render: () => html`
    <ui-data-grid
      label="Employees"
      resizable
      .columns=${columns.map((c) => (c.id === 'name' ? { ...c, minWidth: 120, maxWidth: 320 } : c))}
      .rows=${rows.slice(0, 1000)}
    ></ui-data-grid>
  `,
  play: async ({ canvasElement }) => {
    const grid = host(canvasElement);
    const onResize = fn();
    grid.addEventListener('ui-column-resize', onResize);
    const name = await inGrid(canvasElement).findByRole('button', { name: 'Name' });
    await waitFor(() => expect(grid.shadowRoot!.querySelector('.rz')).not.toBeNull());
    name.focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{ArrowRight}{/Alt}');
    await expect(onResize).toHaveBeenCalledTimes(2);
    await expect(grid.columnWidths).toEqual({ name: 212 });
    // Setting the widths from code fires nothing.
    grid.columnWidths = {};
    await grid.updateComplete;
    await expect(onResize).toHaveBeenCalledTimes(2);
  },
};

/**
 * `reorderable`: drag a header within its pinned group, press Alt+Shift+ArrowLeft or
 * Alt+Shift+ArrowRight on it, or open its column menu (the dots, or Alt+ArrowDown) to move it or
 * pin it to an edge. `columnOrder` and `columnPinning` hold the result; `ui-column-move` reports
 * each change. The play function ends with the menu open.
 */
export const ReorderableColumns: Story = {
  render: () => html`
    <ui-data-grid
      label="Employees"
      reorderable
      resizable
      style="max-inline-size: 48rem"
      .columns=${columns}
      .rows=${rows.slice(0, 1000)}
    ></ui-data-grid>
  `,
  play: async ({ canvasElement }) => {
    const grid = host(canvasElement);
    const canvas = inGrid(canvasElement);
    const onMove = fn();
    grid.addEventListener('ui-column-move', onMove);
    await canvas.findByRole('button', { name: 'Name column options' });
    const name = canvas.getByRole('button', { name: 'Name' });
    name.focus();
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}');
    await waitFor(() => expect(grid.columnOrder.slice(0, 2)).toEqual(['team', 'name']));
    await expect(onMove).toHaveBeenCalledTimes(1);
    // Pin Name to the left from its menu.
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await userEvent.click(await canvas.findByRole('menuitem', { name: 'Pin to the left' }));
    await waitFor(() => expect(grid.columnPinning).toEqual({ name: 'start' }));
    await expect(onMove).toHaveBeenCalledTimes(2);
    // Setting the order from code fires nothing.
    grid.columnOrder = [];
    await grid.updateComplete;
    await expect(onMove).toHaveBeenCalledTimes(2);
    await userEvent.click(canvas.getByRole('button', { name: 'Salary column options' }));
    await expect(await canvas.findByRole('menu', { name: 'Salary column options' })).toBeVisible();
  },
};

/**
 * `editable` on a column: Enter, F2 or a double click edits a cell; Enter commits, Escape
 * cancels, and leaving the editor commits. `ui-cell-edit-commit` is cancelable; here salaries
 * above 200,000 are refused. The play function ends with an editor open.
 */
export const InlineEditing: Story = {
  render: () => {
    const data = employees(200);
    return html`
      <ui-data-grid
        label="Employees"
        .columns=${columns.map((c) =>
          c.id === 'name' || c.id === 'salary' || c.id === 'city' ? { ...c, editable: true } : c,
        )}
        .rows=${data}
        @ui-cell-edit-commit=${(e: CustomEvent<{ column: string; value: unknown }>) => {
          if (e.detail.column === 'salary' && Number(e.detail.value) > 200_000) e.preventDefault();
        }}
      ></ui-data-grid>
    `;
  },
  play: async ({ canvasElement }) => {
    const grid = host(canvasElement);
    const canvas = inGrid(canvasElement);
    const onCommit = fn();
    grid.addEventListener('ui-cell-edit-commit', onCommit);
    // Waits use getBy: findBy cannot observe a shadow root once it has to wait.
    const focused = () => grid.shadowRoot!.activeElement;
    await waitFor(() => expect(canvas.getByRole('gridcell', { name: 'Employee 1' })).toBeVisible());
    // The editing feature loads on demand; read-only cells are marked once it has.
    await waitFor(() => expect(grid.shadowRoot!.querySelector('[aria-readonly]')).not.toBeNull());
    canvas.getByRole('gridcell', { name: 'Employee 1' }).focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByRole('textbox', { name: 'Name' })).toBe(focused()));
    await userEvent.keyboard('Ada Lovelace{Enter}');
    await expect(onCommit).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(canvas.getByRole('gridcell', { name: 'Ada Lovelace' })).toBeVisible(),
    );
    // A refused value stays as it was.
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{F2}');
    await userEvent.keyboard('999999{Enter}');
    await expect(onCommit).toHaveBeenCalledTimes(2);
    await expect(grid.rows[0]!.salary).not.toBe(999_999);
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{Enter}');
    await waitFor(() => expect(canvas.getByRole('textbox', { name: 'City' })).toBe(focused()));
  },
};

/**
 * `exportCsv()` returns the sorted and filtered rows as CSV (the visible columns, with `format`);
 * `exportCsv({ filename })` also downloads it. The CSV code loads on the first call.
 */
export const CsvExport: Story = {
  render: () => {
    const preview = async (e: Event) => {
      const root = (e.target as HTMLElement).closest('div')!;
      const grid = root.querySelector<UiDataGrid<Employee>>('ui-data-grid')!;
      root.querySelector('output')!.textContent = await grid.exportCsv({ rows: 'selected' });
    };
    return html`
      <div style="display: grid; gap: var(--ui-space-3)">
        <ui-data-grid
          label="Employees"
          selection="multiple"
          style="--ui-data-grid-height: 16rem"
          .columns=${columns}
          .rows=${rows.slice(0, 50)}
          .selected=${['e1', 'e2']}
          .sort=${[{ id: 'salary', direction: 'desc' }]}
        ></ui-data-grid>
        <span>
          <ui-button @click=${preview}>Preview selected rows as CSV</ui-button>
          <ui-button
            variant="secondary"
            @click=${(e: Event) =>
              (e.target as HTMLElement)
                .closest('div')!
                .querySelector<UiDataGrid<Employee>>('ui-data-grid')!
                .exportCsv({ filename: 'employees.csv', bom: true })}
            >Download CSV</ui-button
          >
        </span>
        <pre
          role="region"
          aria-label="CSV preview"
          tabindex="0"
          style="margin: 0; max-inline-size: 100%; overflow: auto; font: var(--ui-font-code-md)"
        ><output></output></pre>
      </div>
    `;
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(dataRows(canvasElement).length).toBeGreaterThan(0));
    await userEvent.click(canvasElement.querySelector('ui-button')!);
    const output = canvasElement.querySelector('output')!;
    await waitFor(() => expect(output.textContent).toContain('Name,Team,Role,Salary'));
    await expect(output.textContent!.trim().split('\n')).toHaveLength(3);
  },
};

/**
 * A stand-in for an API: sorts and filters 1,000,000 generated rows and answers after 150 ms,
 * honouring the abort signal.
 */
const fakeServer: ServerDataSource<Employee> = {
  getRows: ({ start, end, sort, filters, signal }) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const total = 1_000_000;
        const name = filters.find((f) => f.id === 'name' && f.type === 'text');
        const desc = sort[0]?.id === 'name' && sort[0].direction === 'desc';
        // Only rows `start` to `end` are built: the server does the work, the grid gets a slice.
        const match = name?.type === 'text' ? name.value.replace(/\D/g, '') : '';
        const count = match ? Math.min(total, 1) : total;
        const rows = Array.from({ length: Math.max(0, Math.min(end, count) - start) }, (_, i) => {
          const n = match ? Number(match) : desc ? total - (start + i) : start + i + 1;
          return { ...employees(1)[0]!, id: `e${n}`, name: `Employee ${n}` };
        });
        resolve({ rows, total: count });
      }, 150);
      signal.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      });
    }),
};

/**
 * `dataSource`: rows come from a server, a page around the view at a time. Rows still loading
 * show placeholders and the grid is `aria-busy`; sorting and filtering are sent to the server.
 */
export const ServerDataSourceStory: Story = {
  name: 'Server data source',
  render: () => html`
    <ui-data-grid
      label="Employees"
      selection="multiple"
      .columns=${columns.map((c) => (c.id === 'name' ? { ...c, filter: 'text' as const } : c))}
      .dataSource=${fakeServer}
    ></ui-data-grid>
  `,
  play: async ({ canvasElement }) => {
    const grid = host(canvasElement);
    const canvas = inGrid(canvasElement);
    const body = () => grid.shadowRoot!.querySelector('[role="grid"]')!;
    await waitFor(() => expect(body()).toHaveAttribute('aria-rowcount', '1000002'), {
      timeout: 3000,
    });
    await waitFor(() => expect(canvas.getByRole('gridcell', { name: 'Employee 1' })).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: 'Name' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Name' }));
    await waitFor(
      () => expect(canvas.getByRole('gridcell', { name: 'Employee 1000000' })).toBeVisible(),
      { timeout: 3000 },
    );
    await waitFor(() => expect(body()).not.toHaveAttribute('aria-busy'));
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
