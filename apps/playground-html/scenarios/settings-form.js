// Scenario `/scenarios/settings-form` (e2e/README.md) without a framework: listeners stand in
// for bindings, the outputs read the elements' properties. No inline script and no markup
// sinks (textContent only), so it runs under the strict CSP with Trusted Types.
const $ = (selector) => document.querySelector(selector);
const out = (id) => $(`[data-testid="${id}"]`);
const form = $('form');
const bio = $('ui-textarea');
const topics = $('ui-checkbox-group');
const alerts = $('ui-switch');
const plan = $('ui-radio-group');
const country = $('ui-select');
const events = [];

const log = (event) => {
  events.push(event);
  out('event-log').textContent = events.join(' ');
};
const sync = () => {
  out('bio-value').textContent = bio.value;
  out('topics-value').textContent = topics.values.join(',');
  out('alerts-value').textContent = String(alerts.checked);
  out('plan-value').textContent = plan.value;
  out('country-value').textContent = country.value;
};

bio.addEventListener('input', () => {
  sync();
  log('input:bio');
});
bio.addEventListener('change', () => log('change:bio'));
topics.addEventListener('change', () => {
  sync();
  log('change:topics');
});
alerts.addEventListener('change', () => {
  sync();
  log('change:alerts');
});
plan.addEventListener('change', () => {
  sync();
  log('change:plan');
});
country.addEventListener('change', () => {
  sync();
  log('change:country');
});
$('[data-action="fill"]').addEventListener('click', () => {
  // Setting properties from code fires no events, so update the outputs here.
  bio.value = 'Hello from code';
  topics.values = ['events', 'offers'];
  alerts.checked = false;
  plan.value = 'pro';
  country.value = 'fr';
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
