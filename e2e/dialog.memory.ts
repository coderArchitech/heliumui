// Memory (TDD §21, nightly): 1,000 dialog open/close cycles in each playground must leave the
// JS heap within 5% of where it started. Chromium only (Chrome DevTools Protocol heap usage).
// Runs with `E2E_SUITE=memory pnpm e2e --project=<name>`; nightly.yml runs every project.
import { expect, test, type Page } from '@playwright/test';

const CYCLES = Number(process.env.MEMORY_CYCLES ?? 1000);
const WARMUP = Number(process.env.MEMORY_WARMUP ?? 300);
const MAX_GROWTH = 0.05;

/** Open and close the scenario's dialog `n` times, in the page (fast, real framework handlers). */
async function cycle(page: Page, n: number): Promise<void> {
  await page.evaluate(async (count) => {
    const find = (selector: string, text: string) =>
      [...document.querySelectorAll<HTMLElement>(selector)].find(
        (el) => el.textContent?.trim() === text,
      )!;
    const dialog = document.querySelector('ui-dialog') as HTMLElement & { open: boolean };
    const until = async (done: () => boolean) => {
      for (let i = 0; i < 200 && !done(); i++) await new Promise(requestAnimationFrame);
      if (!done()) throw new Error('dialog did not change state');
    };
    for (let i = 0; i < count; i++) {
      find('ui-button', 'Edit profile').click();
      await until(() => dialog.open);
      // "Save" closes the dialog through framework state.
      find('ui-button', 'Save').click();
      await until(() => !dialog.open);
    }
  }, n);
}

test('1,000 dialog open/close cycles keep the heap within 5%', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'heap usage needs the Chrome DevTools Protocol');
  test.setTimeout(5 * 60_000);
  await page.goto('/scenarios/overlays');
  await expect(page.getByTestId('framework')).toBeVisible();
  const cdp = await page.context().newCDPSession(page);
  const heap = async () => {
    for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage');
    return (await cdp.send('Runtime.getHeapUsage')).usedSize;
  };

  await cycle(page, WARMUP); // first-use allocations (styles, templates, framework caches)
  const before = await heap();
  await cycle(page, CYCLES);
  const after = await heap();
  const growth = (after - before) / before;
  test.info().annotations.push({
    type: 'heap',
    description: `${(before / 1024).toFixed(0)} KB -> ${(after / 1024).toFixed(0)} KB (${(growth * 100).toFixed(2)}%) after ${CYCLES} cycles`,
  });
  console.log(`heap ${before} -> ${after} (${(growth * 100).toFixed(2)}%)`);
  expect(growth).toBeLessThanOrEqual(MAX_GROWTH);
});
