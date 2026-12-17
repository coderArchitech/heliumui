// select-open-10k (TDD §25): open a list of 10,000 options and time it to the first paint of
// the panel. `ui-select` does not virtualise (its options are light-DOM elements the app
// renders), so long lists belong in `ui-combobox`, which renders only the rows in view; this
// benchmark measures the combobox (TDD §20, P1-20, RFC-0021).
import { type Load, layout, nextPaint, record, settled } from '../harness.ts';

type ComboboxLike = HTMLElement & {
  open?: boolean;
  options?: { value: string; label: string }[];
  updateComplete?: Promise<unknown>;
};

export default async function run(load: Load): Promise<void> {
  await load();
  const combobox = document.createElement('ui-combobox') as ComboboxLike;
  combobox.setAttribute('label', 'Country');
  combobox.options = Array.from({ length: 10_000 }, (_, i) => ({
    value: `v${i}`,
    label: `Option ${i}`,
  }));
  document.body.append(combobox);
  await settled([combobox]);
  await nextPaint();

  const start = performance.now();
  combobox.open = true;
  await settled([combobox]);
  layout();
  await nextPaint();
  record('select-open-10k', start);
}
