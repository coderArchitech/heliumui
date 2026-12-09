'use client';
import { useState, version } from 'react';
import { Button, DataGrid } from '@heliumui/react';
import type { ColumnDef, DataGridRow, FilterModel, SortModel } from '@heliumui/ui/data-grid';

// A type alias (not an interface), so it is assignable to the grid's `Record<string, unknown>` rows.
type Order = {
  id: string;
  customer: string;
  total: number;
};

const NAMES = ['Ada', 'Grace', 'Alan', 'Linus', 'Barbara', 'Ken'];
// Module constants, so every render passes the same arrays (the grid re-reads changed ones).
const rows: Order[] = Array.from({ length: 12 }, (_, i) => ({
  id: `o${i + 1}`,
  customer: `${NAMES[i % NAMES.length]} ${i + 1}`,
  total: ((i * 37) % 100) + 10,
}));
const columns: ColumnDef<DataGridRow>[] = [
  { id: 'customer', header: 'Customer', filter: 'text' },
  { id: 'total', header: 'Total', align: 'end' },
];

/**
 * Scenario `/scenarios/data-grid` (e2e/README.md): a `DataGrid` with `selected`, `sort` and
 * `filters` bound to state (set from `onUiSelectionChange`, `onUiSortChange`,
 * `onUiFilterChange`), `onUiRowActivate` logged, and a button that selects from code. Shared by
 * the Vite (React 18 and 19) and Next.js builds.
 */
export function DataGridScenario() {
  const [selected, setSelected] = useState<string[]>([]);
  const [sort, setSort] = useState<SortModel>([]);
  const [filters, setFilters] = useState<FilterModel>([]);
  const [events, setEvents] = useState<string[]>([]);
  const log = (event: string) => setEvents((list) => [...list, event]);

  return (
    <>
      <h1>Data grid</h1>
      <p data-testid="framework">React {version}</p>
      <DataGrid
        label="Orders"
        selection="multiple"
        columns={columns}
        rows={rows}
        selected={selected}
        sort={sort}
        filters={filters}
        onUiSelectionChange={(e) => {
          setSelected(e.detail.selected);
          log('selection-change');
        }}
        onUiSortChange={(e) => {
          setSort(e.detail.sort);
          log(`sort-change:${e.detail.column}`);
        }}
        onUiFilterChange={(e) => {
          setFilters(e.detail.filters);
          log(`filter-change:${e.detail.column}`);
        }}
        onUiRowActivate={(e) => log(`row-activate:${e.detail.key}`)}
      />
      <section className="actions">
        <Button type="button" onClick={() => setSelected(['o2'])}>
          Select from code
        </Button>
      </section>
      <dl>
        <dt>Selected (bound)</dt>
        <dd>
          <output data-testid="selected-value">{selected.join(',')}</output>
        </dd>
        <dt>Sort (bound)</dt>
        <dd>
          <output data-testid="sort-value">
            {sort.map((s) => `${s.id}:${s.direction}`).join(',')}
          </output>
        </dd>
        <dt>Events</dt>
        <dd>
          <output data-testid="event-log">{events.join(' ')}</output>
        </dd>
      </dl>
    </>
  );
}
