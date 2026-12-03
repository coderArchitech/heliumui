/**
 * grid-100k-scroll (TDD §25): scrolls a 100,000 × 20 `ui-data-grid` for 5 s in Playwright's
 * Chromium, records every frame and a Chromium trace, and fails below 58 fps on average or on
 * any frame over 50 ms. Scaffold: it exits 0 with "skipped" until `@heliumui/ui/data-grid` is
 * built (P2-02); check the grid's data API against the component when it lands.
 *
 * Usage: `pnpm grid-scroll` (`PW_CHROMIUM_PATH` picks a local Chromium). The trace goes to
 * `dist/grid-100k-scroll.trace.json`.
 *
 * @module
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';

import { BENCHMARKS } from '../src/benchmarks.ts';
import { REPO_ROOT, hasComponent, heliumuiFrom } from '../src/impl.ts';
import { serve } from '../src/serve.ts';
import { BENCH_DIR, DIST } from './build.ts';

const benchmark = BENCHMARKS.find((b) => b.name === 'grid-100k-scroll')!;
const MIN_FPS = 58;
const MAX_FRAME_MS = 50;

if (!benchmark.components.every((dir) => hasComponent(REPO_ROOT, dir))) {
  console.log(`skipped ${benchmark.name}: ${benchmark.skip}`);
  process.exit(0);
}

const dir = join(DIST, 'trace');
mkdirSync(dir, { recursive: true });
await build({
  stdin: {
    contents: `
      import '@heliumui/ui/data-grid';
      const grid = document.createElement('ui-data-grid');
      grid.style.blockSize = '100vh';
      grid.columns = Array.from({ length: 20 }, (_, c) => ({ field: 'c' + c, header: 'Column ' + c }));
      grid.rows = Array.from({ length: 100000 }, (_, r) => {
        const row = { id: String(r) };
        for (let c = 0; c < 20; c++) row['c' + c] = r + ':' + c;
        return row;
      });
      grid.rowKey = (row) => row.id;
      document.body.append(grid);
      window.gridReady = grid.updateComplete;
    `,
    resolveDir: BENCH_DIR,
    sourcefile: 'grid-100k-scroll.entry.js',
  },
  bundle: true,
  minify: true,
  format: 'esm',
  outfile: join(dir, 'grid.js'),
  plugins: [heliumuiFrom(REPO_ROOT)],
  logLevel: 'error',
});
writeFileSync(
  join(dir, 'index.html'),
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="icon" href="data:,"><title>grid-100k-scroll</title></head><body style="margin:0"><script type="module" src="./grid.js"></script></body></html>',
);

const { origin, server } = await serve(dir);
const executablePath = process.env.PW_CHROMIUM_PATH;
const browser = await chromium.launch(
  executablePath ? { executablePath, args: ['--no-sandbox'] } : undefined,
);
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(`${origin}/index.html`);
  await page.evaluate(() => (window as unknown as { gridReady: Promise<unknown> }).gridReady);
  await browser.startTracing(page, { path: join(DIST, 'grid-100k-scroll.trace.json') });
  await page.evaluate(() => {
    const w = window as unknown as { frames_: number[] };
    w.frames_ = [];
    let last = performance.now();
    const tick = (now: number) => {
      w.frames_.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.mouse.move(640, 400);
  const end = Date.now() + 5000;
  while (Date.now() < end) await page.mouse.wheel(0, 400);
  const frames = await page.evaluate(() => (window as unknown as { frames_: number[] }).frames_);
  await browser.stopTracing();
  const total = frames.reduce((a, b) => a + b, 0);
  const fps = (frames.length / total) * 1000;
  const worst = Math.max(...frames);
  console.log(
    `${benchmark.name}: ${fps.toFixed(1)} fps average, worst frame ${worst.toFixed(1)} ms`,
  );
  if (fps < MIN_FPS || worst > MAX_FRAME_MS) {
    console.error(`fails: needs ≥ ${MIN_FPS} fps and no frame > ${MAX_FRAME_MS} ms`);
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  server.close();
}
