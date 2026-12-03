// select-open-10k (TDD §25), scaffold: open a ui-select with 10,000 options (virtualised) and
// time it to the first paint of the panel. Skipped until ui-select exists (P1-20); check the
// option API and the open trigger against the component when it lands.
import { type Load, layout, nextPaint, record, settled } from '../harness.ts';

type SelectLike = HTMLElement & { open?: boolean; updateComplete?: Promise<unknown> };

export default async function run(load: Load): Promise<void> {
  await load();
  const select = document.createElement('ui-select') as SelectLike;
  select.setAttribute('label', 'Country');
  for (let i = 0; i < 10_000; i++) {
    const option = document.createElement('ui-option');
    option.setAttribute('value', `v${i}`);
    option.textContent = `Option ${i}`;
    select.append(option);
  }
  document.body.append(select);
  await settled([select]);
  await nextPaint();

  const start = performance.now();
  select.open = true;
  await settled([select]);
  layout();
  await nextPaint();
  record('select-open-10k', start);
}
