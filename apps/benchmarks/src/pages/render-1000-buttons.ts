// render-1000-buttons (TDD §25): define, render and paint 1,000 ui-button.
import { type Load, layout, nextPaint, record, settled } from '../harness.ts';

export default async function run(load: Load): Promise<void> {
  await nextPaint(); // start from an idle page
  const start = performance.now();
  await load();
  const host = document.createElement('div');
  for (let i = 0; i < 1000; i++) {
    const button = document.createElement('ui-button');
    button.textContent = `Button ${i}`;
    host.append(button);
  }
  document.body.append(host);
  await settled(host.children);
  layout();
  await nextPaint();
  record('render-1000-buttons', start);
}
