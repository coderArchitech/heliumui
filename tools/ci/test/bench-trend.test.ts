import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
  MAX_ENTRIES,
  appendEntry,
  compareMetrics,
  tachometerMetrics,
  trendReport,
  type TrendEntry,
} from '../src/bench-trend.ts';
import { run } from '../src/run.ts';

function results() {
  const dir = mkdtempSync(join(tmpdir(), 'ci-bench-'));
  writeFileSync(
    join(dir, 'render-1000-buttons.results.json'),
    JSON.stringify({
      benchmarks: [
        {
          name: 'render-1000-buttons [pr]',
          measurement: { entryName: 'render' },
          mean: { low: 60, high: 64 },
        },
        {
          name: 'render-1000-buttons [main]',
          measurement: { entryName: 'render' },
          mean: { low: 1, high: 2 },
        },
      ],
    }),
  );
  writeFileSync(join(dir, 'other.json'), '{}');
  writeFileSync(
    join(dir, 'compare.json'),
    JSON.stringify([
      { component: 'button', library: 'heliumui', size: { brotli: 7400 }, renderMedianMs: 62 },
      { component: 'button', library: 'shoelace', size: { brotli: 15700 }, renderMedianMs: 107 },
    ]),
  );
  return dir;
}

describe('bench-trend', () => {
  it('reads PR-side Tachometer means and heliumui comparison rows', () => {
    const dir = results();
    assert.deepEqual(tachometerMetrics(dir), [
      { name: 'tachometer render-1000-buttons / render', unit: 'ms', value: 62 },
    ]);
    assert.deepEqual(compareMetrics(join(dir, 'compare.json')), [
      { name: 'button brotli', unit: 'B', value: 7400 },
      { name: 'button render 1,000', unit: 'ms', value: 62 },
    ]);
    assert.deepEqual(tachometerMetrics(join(dir, 'missing')), []);
  });

  it('keeps one entry per commit and caps the history', () => {
    let history: TrendEntry[] = [];
    for (let i = 0; i < MAX_ENTRIES + 5; i++) {
      history = appendEntry(history, { date: `d${i}`, sha: `s${i}`, metrics: { a: i } });
    }
    assert.equal(history.length, MAX_ENTRIES);
    assert.equal(history.at(-1)!.sha, `s${MAX_ENTRIES + 4}`);
    history = appendEntry(history, { date: 'again', sha: history.at(-1)!.sha, metrics: { a: 0 } });
    assert.equal(history.length, MAX_ENTRIES);
    assert.equal(history.at(-1)!.date, 'again');
  });

  it('compares tonight with the median of the previous nights and flags drift', () => {
    const nights = [100, 102, 98, 100, 101, 99, 100].map((v, i) => ({
      date: `d${i}`,
      sha: `s${i}`,
      metrics: { r: v, b: 7000 },
    }));
    const report = trendReport(
      [...nights, { date: 'today', sha: 'abcdef0123', metrics: { r: 120, b: 7000 } }],
      { r: 'ms', b: 'B' },
    );
    assert.match(
      report,
      /\| r \| 120\.0 ms \| 100\.0 ms \| 100\.0 ms \| \+20\.0% \*\*slower\/larger\*\* \|/,
    );
    assert.match(report, /\| b \| 7\.00 kB \| 7\.00 kB \| 7\.00 kB \| \+0\.0% \|/);
    assert.match(
      trendReport([{ date: 'd', sha: 'x', metrics: { r: 1 } }], {}),
      /\| r \| 1\.0 ms \| – \| – \| – \|/,
    );
  });

  it('runs from the CLI, carrying the history forward', async () => {
    const dir = results();
    const out = join(dir, 'history.json');
    const io = (sha: string) => ({ stdout: () => {}, stderr: () => {}, env: {}, root: dir, sha });
    const args = (sha: string) => [
      'bench-trend',
      '--tachometer',
      dir,
      '--compare',
      join(dir, 'compare.json'),
      '--history',
      out,
      '--out',
      out,
      '--sha',
      sha,
      '--date',
      '2026-12-15',
    ];
    assert.equal(await run(args('one'), io('one')), 0);
    assert.equal(await run(args('two'), io('two')), 0);
    const { entries } = JSON.parse(readFileSync(out, 'utf8'));
    assert.deepEqual(
      entries.map((e: TrendEntry) => e.sha),
      ['one', 'two'],
    );
    assert.equal(entries[1].metrics['button brotli'], 7400);
  });
});
