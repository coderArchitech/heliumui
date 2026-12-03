/**
 * Loads every built benchmark page in Playwright's Chromium and prints the median of each
 * measure. A quick local check that the pages work (Tachometer needs a chromedriver that
 * matches the browser); it applies no rules. Usage: `pnpm smoke [runs]`; `PW_CHROMIUM_PATH`
 * picks a local Chromium.
 *
 * @module
 */
import { chromium } from 'playwright';

import { median } from '../src/impl.ts';
import { serve } from '../src/serve.ts';
import { DIST, buildPages } from './build.ts';

const runs = Number(process.argv[2] ?? 5);
const { pages, skipped } = await buildPages();
const { origin, server } = await serve(DIST);
const executablePath = process.env.PW_CHROMIUM_PATH;
const browser = await chromium.launch(
  executablePath ? { executablePath, args: ['--no-sandbox'] } : undefined,
);
try {
  for (const { benchmark, impl, url } of pages) {
    const entries = [benchmark.name, ...(benchmark.extraMeasures ?? [])];
    const values: Record<string, number[]> = Object.fromEntries(entries.map((e) => [e, []]));
    for (let i = 0; i < runs; i++) {
      const page = await browser.newPage();
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      await page.goto(`${origin}/${url}`);
      for (const entry of entries) {
        await page.waitForFunction((n) => performance.getEntriesByName(n).length > 0, entry, {
          timeout: 30_000,
        });
        values[entry]!.push(
          await page.evaluate((n) => performance.getEntriesByName(n)[0]!.duration, entry),
        );
      }
      if (errors.length) throw new Error(`${url}: ${errors.join('; ')}`);
      await page.close();
    }
    for (const entry of entries) {
      console.log(
        `${impl.id.padEnd(4)} ${entry.padEnd(30)} median ${median(values[entry]!).toFixed(1).padStart(7)} ms  (${runs} runs)`,
      );
    }
  }
  for (const s of skipped) console.log(`skipped ${s.benchmark.name}: ${s.reason}`);
} finally {
  await browser.close();
  server.close();
}
