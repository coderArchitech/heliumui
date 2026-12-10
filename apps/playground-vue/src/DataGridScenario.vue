<script setup lang="ts">
// Scenario `/scenarios/data-grid` (e2e/README.md): `ui-data-grid` used natively (no wrapper: it
// has no v-model), `:selected`, `:sort` and `:filters` bound to refs that its
// `@ui-selection-change`, `@ui-sort-change` and `@ui-filter-change` events set,
// `@ui-row-activate` logged, and a button that selects from code. Shared by the Vite and Nuxt
// builds.
import { ref, shallowRef, version } from 'vue';
import type {
  ColumnDef,
  DataGridRow,
  DataGridFilterChangeDetail,
  DataGridRowActivateDetail,
  DataGridSelectionChangeDetail,
  DataGridSortChangeDetail,
  FilterModel,
  SortModel,
} from '@heliumui/ui/data-grid';
// Elements without a wrapper are used natively; import them to define them.
import '@heliumui/ui/button';
import '@heliumui/ui/data-grid';

// A type alias (not an interface), so it is assignable to the grid's `Record<string, unknown>` rows.
type Order = {
  id: string;
  customer: string;
  total: number;
};

const NAMES = ['Ada', 'Grace', 'Alan', 'Linus', 'Barbara', 'Ken'];
const rows: Order[] = Array.from({ length: 12 }, (_, i) => ({
  id: `o${i + 1}`,
  customer: `${NAMES[i % NAMES.length]} ${i + 1}`,
  total: ((i * 37) % 100) + 10,
}));
const columns: ColumnDef<DataGridRow>[] = [
  { id: 'customer', header: 'Customer', filter: 'text' },
  { id: 'total', header: 'Total', align: 'end' },
];

// Shallow refs: the grid gets the arrays themselves, not reactive proxies.
const selected = shallowRef<string[]>([]);
const sort = shallowRef<SortModel>([]);
const filters = shallowRef<FilterModel>([]);
const events = ref<string[]>([]);
const log = (event: string) => events.value.push(event);

function onSelect(event: Event) {
  selected.value = (event as CustomEvent<DataGridSelectionChangeDetail>).detail.selected;
  log('selection-change');
}
function onSort(event: Event) {
  const { detail } = event as CustomEvent<DataGridSortChangeDetail>;
  sort.value = detail.sort;
  log(`sort-change:${detail.column}`);
}
function onFilter(event: Event) {
  const { detail } = event as CustomEvent<DataGridFilterChangeDetail>;
  filters.value = detail.filters;
  log(`filter-change:${detail.column}`);
}
function onActivate(event: Event) {
  log(`row-activate:${(event as CustomEvent<DataGridRowActivateDetail>).detail.key}`);
}
</script>

<template>
  <h1>Data grid</h1>
  <p data-testid="framework">Vue {{ version }}</p>
  <ui-data-grid
    label="Orders"
    selection="multiple"
    :columns.prop="columns"
    :rows.prop="rows"
    :selected.prop="selected"
    :sort.prop="sort"
    :filters.prop="filters"
    @ui-selection-change="onSelect"
    @ui-sort-change="onSort"
    @ui-filter-change="onFilter"
    @ui-row-activate="onActivate"
  ></ui-data-grid>
  <section class="actions">
    <ui-button type="button" @click="selected = ['o2']">Select from code</ui-button>
  </section>
  <dl>
    <dt>Selected (bound)</dt>
    <dd>
      <output data-testid="selected-value">{{ selected.join(',') }}</output>
    </dd>
    <dt>Sort (bound)</dt>
    <dd>
      <output data-testid="sort-value">{{
        sort.map((s) => `${s.id}:${s.direction}`).join(',')
      }}</output>
    </dd>
    <dt>Events</dt>
    <dd>
      <output data-testid="event-log">{{ events.join(' ') }}</output>
    </dd>
  </dl>
</template>
