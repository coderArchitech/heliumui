/**
 * Runs the render benchmarks with Tachometer (TDD §25): every built benchmark against the PR
 * and, when `BENCH_BASE_DIR` holds a built checkout of the base branch, against `main`, in the
 * same browser and run so machine noise cancels out. Writes a Markdown report (to
 * `$GITHUB_STEP_SUMMARY` in CI) and exits 1 when the PR is more than a rule's
 * `maxRegressionPct` slower than `main` (the whole 95% confidence interval past it), or when the
 * median run breaks the long-task rule, or over an absolute time budget (unless the rule's
 * `budgetReportOnly` gives a reason it only reports).
 *
 * The script starts chromedriver itself and hands Tachometer its URL (`remoteUrl`), so the
 * driver that matches the installed Chrome is used rather than the `chromedriver` npm package
 * (patched out in `patches/tachometer@0.7.2.patch`).
 *
 * Env: `BENCH_BASE_DIR` (built base checkout), `CHROME_BIN` (Chrome binary; default: the one
 * chromedriver finds), `CHROMEDRIVER` (driver binary; default `chromedriver` on `PATH`),
 * `CHROMEDRIVER_DISABLE_BUILD_CHECK=1` (allow a driver of another major version, local runs
 * only), `BENCH_SAMPLES` (default 30), `BENCH_TIMEOUT_MIN` (auto-sample minutes per benchmark,
 * default 2), `BENCH_REPORT` (also write the report to this file), `PERF_REGRESSION_ACCEPTED=true`
 * (the PR's `perf-regression-accepted` label: report failures but exit 0).
 *
 * @module
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Benchmark } from '../src/benchmarks.ts';
import { median } from '../src/impl.ts';
import { BENCH_DIR, type BuiltPage, DIST, buildPages } from './build.ts';

interface Interval {
  low: number;
  high: number;
}
interface TachometerResult {
  name: string;
  measurement: { name?: string; entryName?: string };
  mean: Interval;
  differences: ({ absolute: Interval; percentChange: Interval } | null)[];
  samples: number[];
}

const env = process.env;
const samples = Number(env.BENCH_SAMPLES ?? 30);
const timeout = Number(env.BENCH_TIMEOUT_MIN ?? 2);

/** A free localhost port. */
const freePort = () =>
  new Promise<number>((resolve) => {
    const srv = createServer().listen(0, '127.0.0.1', () => {
      const { port } = srv.address() as { port: number };
      srv.close(() => resolve(port));
    });
  });

/** Starts chromedriver and waits until it answers; returns its URL and a stop function. */
async function startDriver(): Promise<{ url: string; stop: () => void }> {
  const port = await freePort();
  const args = [`--port=${port}`];
  if (env.CHROMEDRIVER_DISABLE_BUILD_CHECK === '1') args.push('--disable-build-check');
  const child = spawn(env.CHROMEDRIVER ?? 'chromedriver', args, { stdio: 'ignore' });
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${url}/status`)).ok) return { url, stop: () => child.kill() };
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  child.kill();
  throw new Error(`chromedriver did not start (${env.CHROMEDRIVER ?? 'chromedriver'})`);
}

const fmt = (ms: number) => `${ms.toFixed(1)} ms`;
const interval = (i: Interval, unit = ' ms') => `${i.low.toFixed(1)} – ${i.high.toFixed(1)}${unit}`;

/** Runs one benchmark (all its implementations) and returns Tachometer's JSON results. */
function runTachometer(
  benchmark: Benchmark,
  pages: BuiltPage[],
  remoteUrl: string,
): TachometerResult[] {
  const browser = {
    name: 'chrome',
    headless: true,
    remoteUrl,
    ...(env.CHROME_BIN ? { binary: env.CHROME_BIN } : {}),
    addArguments: ['--no-sandbox', '--disable-gpu'],
  };
  const entries = [benchmark.name, ...(benchmark.extraMeasures ?? [])];
  const config = {
    root: '.',
    sampleSize: samples,
    timeout,
    autoSampleConditions: [
      `-${benchmark.rule.maxRegressionPct ?? 5}%`,
      `+${benchmark.rule.maxRegressionPct ?? 5}%`,
    ],
    benchmarks: pages.map((p) => ({
      name: `${benchmark.name} [${p.impl.id}]`,
      url: p.url,
      browser,
      measurement: entries.map((entryName) => ({
        mode: 'performance',
        entryName,
        name: entryName,
      })),
    })),
  };
  const configPath = join(DIST, `${benchmark.name}.tachometer.json`);
  const jsonPath = join(DIST, `${benchmark.name}.results.json`);
  writeFileSync(configPath, JSON.stringify(config, null, 2));
  const run = spawnSync(
    'pnpm',
    ['exec', 'tachometer', '--config', configPath, '--json-file', jsonPath],
    { cwd: BENCH_DIR, stdio: 'inherit' },
  );
  if (run.status !== 0)
    throw new Error(`tachometer failed for ${benchmark.name} (exit ${run.status})`);
  return (JSON.parse(readFileSync(jsonPath, 'utf8')) as { benchmarks: TachometerResult[] })
    .benchmarks;
}

const implOf = (r: TachometerResult) => /\[(pr|main)\]/.exec(r.name)?.[1];
const entryOf = (r: TachometerResult) => r.measurement.entryName ?? r.measurement.name ?? r.name;

const { pages, skipped, impls } = await buildPages();
const hasMain = impls.some((i) => i.id === 'main');
const lines = [
  '## Render benchmarks (Tachometer)',
  '',
  hasMain
    ? 'PR against `main`, same browser and run. Δ is the 95% confidence interval of the change.'
    : 'PR only: the base branch has no built `@heliumui/ui`, so there is nothing to compare with.',
  '',
  '| Benchmark | Measure | PR (mean, 95% CI) | main | Δ vs main | Rule | Result |',
  '| --- | --- | --- | --- | --- | --- | --- |',
];
const failures: string[] = [];

const names = [...new Set(pages.map((p) => p.benchmark.name))];
const driver = names.length ? await startDriver() : undefined;
try {
  for (const name of names) {
    const own = pages.filter((p) => p.benchmark.name === name);
    const benchmark = own[0]!.benchmark;
    const results = runTachometer(benchmark, own, driver!.url);
    for (const entry of [benchmark.name, ...(benchmark.extraMeasures ?? [])]) {
      const pr = results.findIndex((r) => implOf(r) === 'pr' && entryOf(r) === entry);
      const main = results.findIndex((r) => implOf(r) === 'main' && entryOf(r) === entry);
      const prResult = results[pr]!;
      const diff = main >= 0 ? prResult.differences[main] : null;
      const isLongTask = entry.endsWith(':longest-task');
      const checks: string[] = [];
      let ok = true;
      if (isLongTask && benchmark.rule.maxLongTaskMs !== undefined) {
        // Gate on the median run, so one noisy sample does not fail the job; the worst run is
        // reported (R-10 status: docs/contributing/benchmarks.md).
        const typical = median(prResult.samples);
        const worst = Math.max(...prResult.samples);
        checks.push(
          `longest task ≤ ${benchmark.rule.maxLongTaskMs} ms in the median run (median ${fmt(typical)}, worst ${fmt(worst)})`,
        );
        if (typical > benchmark.rule.maxLongTaskMs) ok = false;
      } else if (!isLongTask) {
        const limit = benchmark.rule.maxRegressionPct;
        if (limit !== undefined) {
          checks.push(`≤ ${limit}% slower than main`);
          if (diff && diff.percentChange.low > limit) ok = false;
        }
        const budget = benchmark.rule.budgetMs ?? benchmark.rule.firstPaintMs;
        if (budget !== undefined) {
          const over = prResult.mean.low > budget;
          const reportOnly = benchmark.rule.budgetReportOnly;
          checks.push(
            `budget ${budget} ms${over ? (reportOnly ? ' (over; report-only)' : ' (over)') : ''}`,
          );
          if (over && !reportOnly) ok = false;
        }
      }
      if (!ok) failures.push(`${entry}: ${checks.join('; ')}`);
      lines.push(
        `| ${name} | ${isLongTask ? 'longest task' : 'time'} | ${interval(prResult.mean)} | ${
          main >= 0 ? interval(results[main]!.mean) : '–'
        } | ${diff && !isLongTask ? interval(diff.percentChange, '%') : '–'} | ${checks.join('; ') || '–'} | ${ok ? 'pass' : '**fail**'} |`,
      );
    }
  }
} finally {
  driver?.stop();
}
for (const { benchmark, reason } of skipped) {
  lines.push(`| ${benchmark.name} | – | – | – | – | – | skipped: ${reason} |`);
}
lines.push('');
const report = lines.join('\n');
console.log(report);
if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `${report}\n`);
if (env.BENCH_REPORT) writeFileSync(env.BENCH_REPORT, `${report}\n`);
if (failures.length) {
  console.error(`\n${failures.length} benchmark rule(s) failed:\n- ${failures.join('\n- ')}`);
  // The `perf-regression-accepted` label (TDD §25) accepts the change; the table still shows it.
  if (env.PERF_REGRESSION_ACCEPTED === 'true')
    console.error('Accepted by the perf-regression-accepted label.');
  else process.exitCode = 1;
}
