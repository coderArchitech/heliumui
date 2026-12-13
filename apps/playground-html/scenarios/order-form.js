// Scenario `/scenarios/order-form` (e2e/README.md) without a framework: listeners stand in for
// bindings, the outputs read the elements' properties. No inline script and no markup sinks
// (textContent only), so it runs under the strict CSP with Trusted Types.
const $ = (selector) => document.querySelector(selector);
const out = (id) => $(`[data-testid="${id}"]`);
const form = $('form');
const country = $('ui-combobox');
const quantity = $('ui-number-input');
const attachments = $('ui-file-upload');
const tags = $('ui-multi-select');
const delivery = $('ui-segmented-control');
country.options = [
  { value: 'at', label: 'Austria' },
  { value: 'de', label: 'Germany' },
  { value: 'fr', label: 'France' },
  { value: 'gr', label: 'Greece' },
];
tags.options = [
  { value: 'gift', label: 'Gift wrap' },
  { value: 'express', label: 'Express' },
  { value: 'fragile', label: 'Fragile' },
];
const events = [];

const log = (event) => {
  events.push(event);
  out('event-log').textContent = events.join(' ');
};
const sync = () => {
  out('country-value').textContent = country.value;
  out('quantity-value').textContent = quantity.value;
  out('attachments-value').textContent = attachments.files.map((f) => f.name).join(',');
  out('tags-value').textContent = tags.values.join(',');
  out('delivery-value').textContent = delivery.value;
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
attachments.addEventListener('input', () => log('input:attachments'));
attachments.addEventListener('change', () => {
  sync();
  log('change:attachments');
});
tags.addEventListener('input', () => log('input:tags'));
tags.addEventListener('change', () => {
  sync();
  log('change:tags');
});
delivery.addEventListener('input', () => log('input:delivery'));
delivery.addEventListener('change', () => {
  sync();
  log('change:delivery');
});
$('[data-action="fill"]').addEventListener('click', () => {
  // Setting properties from code fires no events, so update the outputs here.
  country.value = 'gr';
  quantity.valueAsNumber = 5;
  attachments.files = [new File(['%PDF-1.7'], 'order.pdf', { type: 'application/pdf' })];
  tags.values = ['gift', 'fragile'];
  delivery.value = 'express';
  sync();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  // Files show their names.
  const entries = [...new FormData(form)].map(([key, value]) => [
    key,
    typeof value === 'string' ? value : value.name,
  ]);
  out('form-result').textContent = new URLSearchParams(entries).toString();
});
// The `reset` event comes before the controls reset themselves; read them afterwards.
form.addEventListener('reset', () => {
  out('form-result').textContent = '';
  setTimeout(sync);
});
