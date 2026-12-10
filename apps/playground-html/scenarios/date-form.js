// Scenario `/scenarios/date-form` (e2e/README.md) without a framework: listeners stand in for
// bindings, the outputs read the elements' properties. No inline script and no markup sinks
// (textContent only), so it runs under the strict CSP with Trusted Types.
const $ = (selector) => document.querySelector(selector);
const out = (id) => $(`[data-testid="${id}"]`);
const form = $('form');
const start = $('ui-date-picker');
const stay = $('ui-date-range-picker');
// A fixed preset, so the scenario does not depend on today.
stay.presets = [{ label: 'Christmas week', start: '2026-12-21', end: '2026-12-27' }];
const events = [];

const log = (event) => {
  events.push(event);
  out('event-log').textContent = events.join(' ');
};
const sync = () => {
  out('start-value').textContent = start.value;
  out('stay-value').textContent = stay.value;
};

start.addEventListener('input', () => log('input:start'));
start.addEventListener('change', () => {
  sync();
  log('change:start');
});
stay.addEventListener('input', () => log('input:stay'));
stay.addEventListener('change', () => {
  sync();
  log('change:stay');
});
$('[data-action="fill"]').addEventListener('click', () => {
  // Setting properties from code fires no events, so update the outputs here.
  start.value = '2026-11-26';
  stay.value = '2026-12-01/2026-12-05';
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
