// form-200-fields (TDD §25): upgrade and first render of a 200-field form (100 ui-input,
// 100 ui-checkbox), plus the longest task it caused (rule: none over 50 ms).
import { type Load, nextPaint, record, recordValue, settled, watchLongTasks } from '../harness.ts';

const field = (tag: string, attrs: Record<string, string>) => {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  return el;
};

export default async function run(load: Load): Promise<void> {
  // The form is in the page before the elements are defined, as server-rendered markup would
  // be; defining them then upgrades all 200 at once.
  const form = document.createElement('form');
  for (let i = 0; i < 100; i++) {
    const input = field('ui-input', { name: `field-${i}`, label: `Field ${i}`, hint: 'Help text' });
    if (i % 3 === 0) input.setAttribute('required', '');
    form.append(input, field('ui-checkbox', { name: `check-${i}`, label: `Option ${i}` }));
  }
  document.body.append(form);
  await nextPaint();

  const longestTask = watchLongTasks();
  const start = performance.now();
  await load();
  await settled(form.children);
  // No forced layout here (unlike the other pages): it would run style and layout inside the
  // upgrade task and add ~12 ms to the long task this page measures. The browser's own
  // rendering step still lays the form out before `nextPaint()` resolves, so the timed region
  // includes it, in a separate task as on a real page (R-10 sign-off).
  await nextPaint();
  record('form-200-fields', start);
  recordValue('form-200-fields:longest-task', await longestTask());
}
