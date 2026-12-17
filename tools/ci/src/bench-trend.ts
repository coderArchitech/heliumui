/**
 * Benchmark trends for nightly.yml (TDD §21, §25; task R-04). Each night appends one entry
 * (Tachometer means and heliumui's competitor-comparison numbers) to a history kept as a
 * workflow artifact, and writes a Markdown table: tonight, last night, the median of the last
 * seven nights and the change against that median. Report only: a drift over the threshold is
 * flagged in the table, and PR gates (quality-gates) remain what blocks regressions.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export interface TrendEntry {
  date: string;
  sha: string;
  /** Metric name → value (milliseconds or bytes). */
  metrics: Record<string, number>;
}

export interface Metric {
  name: string;
  unit: 'ms' | 'B';
  value: number;
}

interface TachometerJson {
  benchmarks: {
    name: string;
    measurement?: { name?: string; entryName?: string };
    mean: { low: number; high: number };
  }[];
}

interface CompareRow {
  component: string;
  library: string;
  size: { brotli: number };
  renderMedianMs: number;
}

export const MAX_ENTRIES = 120;
export const WINDOW = 7;
export const DRIFT = 0.1;

/** Means of every `*.results.json` Tachometer file in `dir` (the PR build only). */
export function tachometerMetrics(dir: string): Metric[] {
  if (!existsSync(dir)) return [];
  const metrics: Metric[] = [];
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith('.results.json'))
    .sort()) {
    const json = JSON.parse(readFileSync(join(dir, file), 'utf8')) as TachometerJson;
    for (const b of json.benchmarks) {
      if (/\[main\]/.test(b.name)) continue;
      const entry = b.measurement?.entryName ?? b.measurement?.name;
      const base = b.name.replace(/\s*\[pr\]\s*/, '');
      metrics.push({
        name: `tachometer ${base}${entry && entry !== base ? ` / ${entry}` : ''}`,
        unit: 'ms',
        value: (b.mean.low + b.mean.high) / 2,
      });
    }
  }
  return metrics;
}

/** heliumui rows of the competitor comparison: brotli size and median render time. */
export function compareMetrics(file: string): Metric[] {
  if (!existsSync(file)) return [];
  const rows = JSON.parse(readFileSync(file, 'utf8')) as CompareRow[];
  return rows
    .filter((r) => r.library === 'heliumui')
    .flatMap((r) => [
      { name: `${r.component} brotli`, unit: 'B' as const, value: r.size.brotli },
      { name: `${r.component} render 1,000`, unit: 'ms' as const, value: r.renderMedianMs },
    ]);
}

function median(values: number[]): number | undefined {
  if (!values.length) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** The history with tonight's entry appended (one entry per SHA; at most MAX_ENTRIES). */
export function appendEntry(history: TrendEntry[], entry: TrendEntry): TrendEntry[] {
  return [...history.filter((e) => e.sha !== entry.sha), entry].slice(-MAX_ENTRIES);
}

const fmt = (value: number | undefined, unit: 'ms' | 'B') =>
  value === undefined
    ? '–'
    : unit === 'B'
      ? `${(value / 1000).toFixed(2)} kB`
      : `${value.toFixed(1)} ms`;

/** Markdown trend table for the last entry of `history`. */
export function trendReport(history: TrendEntry[], units: Record<string, 'ms' | 'B'>): string {
  const current = history.at(-1);
  if (!current) return '## Benchmark trends\n\nNo results.\n';
  const previous = history.at(-2);
  const window = history.slice(-WINDOW - 1, -1);
  const lines = [
    '## Benchmark trends',
    '',
    `${current.date} (\`${current.sha.slice(0, 7)}\`), ${history.length} nights of history. Median of the previous ${WINDOW} nights; drift over ${DRIFT * 100}% is flagged (report only).`,
    '',
    '| Metric | Tonight | Last night | Median | Change |',
    '| --- | --- | --- | --- | --- |',
  ];
  for (const [name, value] of Object.entries(current.metrics)) {
    const unit = units[name] ?? 'ms';
    const med = median(
      window.map((e) => e.metrics[name]).filter((v): v is number => v !== undefined),
    );
    let change = '–';
    if (med) {
      const delta = (value - med) / med;
      change = `${delta >= 0 ? '+' : ''}${(delta * 100).toFixed(1)}%${delta > DRIFT ? ' **slower/larger**' : ''}`;
    }
    lines.push(
      `| ${name} | ${fmt(value, unit)} | ${fmt(previous?.metrics[name], unit)} | ${fmt(med, unit)} | ${change} |`,
    );
  }
  return `${lines.join('\n')}\n`;
}
