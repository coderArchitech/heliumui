// Scenario `/scenarios/order-form` (e2e/README.md) without a framework: listeners stand in for
// bindings, the outputs read the elements' properties. No inline script and no markup sinks
// (textContent only), so it runs under the strict CSP with Trusted Types.
const $ = (selector) => document.querySelector(selector);
const out = (id) => $(`[data-testid="${id}"]`);
const form = $('form');
const country = $('ui-combobox');
const quantity = $('ui-number-input');
country.options = [
  { value: 'at', label: 'Austria' },
  { value: 'de', label: 'Germany' },
  { value: 'fr', label: 'France' },
  { value: 'gr', label: 'Greece' },
];
const events = [];

const log = (event) => {
  events.push(event);
  out('event-log').textContent = events.join(' ');
};
const sync = () => {
  out('country-value').textContent = country.value;
  out('quantity-value').textContent = quantity.value;
};

country.addEventListener('input', () => {
  sync();
  log('input:country');
});
country.addEventListener('change', () => log('change:country'));
quantity.addEventListener('input', () => {
  sync();
  log('input:quantity');
});
quantity.addEventListener('change', () => log('change:quantity'));
$('[data-action="fill"]').addEventListener('click', () => {
  // Setting properties from code fires no events, so update the outputs here.
  country.value = 'gr';
  quantity.valueAsNumber = 5;
  sync();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  out('form-result').textContent = new URLSearchParams(new FormData(form)).toString();
});
// The `reset` event comes before the controls reset themselves; read them afterwards.
form.addEventListener('reset', () => {
  out('form-result').textContent = '';
  setTimeout(sync);
});
