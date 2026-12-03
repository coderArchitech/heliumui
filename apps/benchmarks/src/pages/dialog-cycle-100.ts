// dialog-cycle-100 (TDD §25), scaffold: open and close a ui-dialog 100 times. Skipped until
// ui-dialog exists (P1-24); check the open/close API against the component when it lands.
import { type Load, layout, nextPaint, record, settled } from '../harness.ts';

type DialogLike = HTMLElement & { open?: boolean; updateComplete?: Promise<unknown> };

export default async function run(load: Load): Promise<void> {
  await load();
  const dialog = document.createElement('ui-dialog') as DialogLike;
  dialog.setAttribute('label', 'Benchmark');
  dialog.textContent = 'Dialog body';
  document.body.append(dialog);
  await settled([dialog]);
  await nextPaint();

  const start = performance.now();
  for (let i = 0; i < 100; i++) {
    dialog.open = true;
    await settled([dialog]);
    layout();
    dialog.open = false;
    await settled([dialog]);
    layout();
  }
  await nextPaint();
  record('dialog-cycle-100', start);
}
