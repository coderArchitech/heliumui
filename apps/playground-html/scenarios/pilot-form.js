// Scenario `/scenarios/pilot-form` (e2e/README.md) without a framework: listeners stand in for
// bindings. No inline script and no markup sinks (textContent only), so it runs under the
// strict CSP with Trusted Types. The autoloader defines the tags as they appear.
const $ = (selector) => document.querySelector(selector);
const out = (id) => $(`[data-testid="${id}"]`);
const form = $('form');
const email = $('ui-input');
const terms = $('ui-checkbox');
const events = [];
let clicks = 0;

const log = (event) => {
  events.push(event);
  out('event-log').textContent = events.join(' ');
};

email.addEventListener('input', () => {
  out('email-value').textContent = email.value;
  log('input:email');
});
email.addEventListener('change', () => log('change:email'));
terms.addEventListener('change', () => {
  out('terms-value').textContent = String(terms.checked);
  log('change:terms');
});
$('[data-action="submit"]').addEventListener('click', () => {
  out('click-count').textContent = String(++clicks);
});
$('[data-action="fill"]').addEventListener('click', () => {
  // Setting properties from code fires no events, so update the outputs here.
  email.value = 'ada@example.com';
  terms.checked = true;
  out('email-value').textContent = email.value;
  out('terms-value').textContent = 'true';
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  out('form-result').textContent = JSON.stringify(Object.fromEntries(new FormData(form)));
});
