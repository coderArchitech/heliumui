import { ChangeDetectionStrategy, Component, VERSION, signal } from '@angular/core';
import { UiModule } from '@heliumui/angular';
import type {
  ColumnDef,
  DataGridRow,
  DataGridFilterChangeDetail,
  DataGridSelectionChangeDetail,
  DataGridSortChangeDetail,
  FilterModel,
  SortModel,
} from '@heliumui/ui/data-grid';

// A type alias (not an interface), so it is assignable to the grid's `Record<string, unknown>` rows.
type Order = {
  id: string;
  customer: string;
  total: number;
};

const NAMES = ['Ada', 'Grace', 'Alan', 'Linus', 'Barbara', 'Ken'];

/**
 * Scenario `/scenarios/data-grid` (e2e/README.md): `ui-data-grid` with `[selected]`, `[sort]`
 * and `[filters]` bound to signals that its `(uiSelectionChange)`, `(uiSortChange)` and
 * `(uiFilterChange)` outputs set, `(uiRowActivate)` logged, and a button that selects from code.
 * OnPush, zoneless and with Zone.js.
 */
@Component({
  selector: 'app-data-grid',
  imports: [UiModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Data grid</h1>
    <p data-testid="framework">Angular {{ version }} ({{ zone }})</p>
    <ui-data-grid
      label="Orders"
      selection="multiple"
      [columns]="columns"
      [rows]="rows"
      [selected]="selected()"
      [sort]="sort()"
      [filters]="filters()"
      (uiSelectionChange)="onSelect($event)"
      (uiSortChange)="onSort($event)"
      (uiFilterChange)="onFilter($event)"
      (uiRowActivate)="log('row-activate:' + $event.detail.key)"
    ></ui-data-grid>
    <section class="actions">
      <ui-button type="button" (click)="selected.set(['o2'])">Select from code</ui-button>
    </section>
    <dl>
      <dt>Selected (bound)</dt>
      <dd>
        <output data-testid="selected-value">{{ selected().join(',') }}</output>
      </dd>
      <dt>Sort (bound)</dt>
      <dd>
        <output data-testid="sort-value">{{ sortText() }}</output>
      </dd>
      <dt>Events</dt>
      <dd>
        <output data-testid="event-log">{{ events().join(' ') }}</output>
      </dd>
    </dl>
  `,
})
export class DataGridComponent {
  readonly version = VERSION.full;
  readonly zone = 'Zone' in globalThis ? 'Zone.js' : 'zoneless';
  readonly rows: Order[] = Array.from({ length: 12 }, (_, i) => ({
    id: `o${i + 1}`,
    customer: `${NAMES[i % NAMES.length]} ${i + 1}`,
    total: ((i * 37) % 100) + 10,
  }));
  readonly columns: ColumnDef<DataGridRow>[] = [
    { id: 'customer', header: 'Customer', filter: 'text' },
    { id: 'total', header: 'Total', align: 'end' },
  ];
  readonly selected = signal<string[]>([]);
  readonly sort = signal<SortModel>([]);
  readonly filters = signal<FilterModel>([]);
  readonly events = signal<string[]>([]);

  log(event: string) {
    this.events.update((list) => [...list, event]);
  }

  sortText() {
    return this.sort()
      .map((s) => `${s.id}:${s.direction}`)
      .join(',');
  }

  onSelect(event: CustomEvent<DataGridSelectionChangeDetail>) {
    this.selected.set(event.detail.selected);
    this.log('selection-change');
  }

  onSort(event: CustomEvent<DataGridSortChangeDetail>) {
    this.sort.set(event.detail.sort);
    this.log(`sort-change:${event.detail.column}`);
  }

  onFilter(event: CustomEvent<DataGridFilterChangeDetail>) {
    this.filters.set(event.detail.filters);
    this.log(`filter-change:${event.detail.column}`);
  }
}
