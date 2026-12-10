// Scenario `/scenarios/data-grid` (e2e/README.md) without a framework: listeners stand in for
// bindings, the outputs read the element's properties. No inline script and no markup sinks
// (textContent only), so it runs under the strict CSP with Trusted Types. The autoloader
// defines the tag; properties set before that are picked up when it upgrades.
const $ = (selector) => document.querySelector(selector);
const out = (id) => $(`[data-testid="${id}"]`);
const grid = $('ui-data-grid');
const events = [];

const NAMES = ['Ada', 'Grace', 'Alan', 'Linus', 'Barbara', 'Ken'];
grid.rows = Array.from({ length: 12 }, (_, i) => ({
  id: `o${i + 1}`,
  customer: `${NAMES[i % NAMES.length]} ${i + 1}`,
  total: ((i * 37) % 100) + 10,
}));
grid.columns = [
  { id: 'customer', header: 'Customer', filter: 'text' },
  { id: 'total', header: 'Total', align: 'end' },
];

const log = (event) => {
  events.push(event);
  out('event-log').textContent = events.join(' ');
};
const sync = () => {
  out('selected-value').textContent = grid.selected.join(',');
  out('sort-value').textContent = grid.sort.map((s) => `${s.id}:${s.direction}`).join(',');
};

// The grid applies a change after its event, so the outputs read the event's detail.
grid.addEventListener('ui-selection-change', (event) => {
  out('selected-value').textContent = event.detail.selected.join(',');
  log('selection-change');
});
grid.addEventListener('ui-sort-change', (event) => {
  out('sort-value').textContent = event.detail.sort.map((s) => `${s.id}:${s.direction}`).join(',');
  log(`sort-change:${event.detail.column}`);
});
grid.addEventListener('ui-filter-change', (event) => log(`filter-change:${event.detail.column}`));
grid.addEventListener('ui-row-activate', (event) => log(`row-activate:${event.detail.key}`));
$('[data-action="select"]').addEventListener('click', () => {
  // Setting properties from code fires no events, so update the outputs here.
  grid.selected = ['o2'];
  sync();
});
