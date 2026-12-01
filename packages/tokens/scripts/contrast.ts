/**
 * Contrast check (TDD §6, FR-THEME-5): resolves every pair in `pairs.json` in every theme
 * and compares the WCAG 2 ratio with the text (4.5:1) or UI (3:1) threshold. Pure, so the
 * tests can feed it synthetic themes; `check-contrast.ts` is the CLI.
 */
import { contrastRatio, type Oklch } from '../src/color.ts';

import type { PairsFile } from './resolve.ts';

export interface ContrastResult {
  theme: string;
  kind: 'text' | 'ui';
  fg: string;
  bg: string;
  /** Rounded down to two decimals; `NaN` when a token is missing. */
  ratio: number;
  min: number;
  pass: boolean;
  error?: string;
}

/** `colours[theme][path]` → colour. Missing pair tokens are reported as failures. */
export function checkContrast(
  colours: Record<string, Record<string, Oklch>>,
  pairs: PairsFile,
): ContrastResult[] {
  const results: ContrastResult[] = [];
  for (const [theme, values] of Object.entries(colours)) {
    const thresholds = pairs.thresholds[theme] ?? pairs.thresholds.default;
    if (!thresholds) throw new Error('pairs.json needs a "default" threshold entry.');
    for (const pair of pairs.pairs) {
      const min = thresholds[pair.kind];
      for (const bg of pair.bg) {
        const base = { theme, kind: pair.kind, fg: pair.fg, bg, min };
        const missing = [pair.fg, bg].filter((p) => !values[p]);
        if (missing.length) {
          results.push({
            ...base,
            ratio: NaN,
            pass: false,
            error: `missing ${missing.join(', ')}`,
          });
          continue;
        }
        const raw = contrastRatio(values[pair.fg]!, values[bg]!);
        // Compare unrounded; round down for display so a failing ratio never prints as passing.
        results.push({ ...base, ratio: Math.floor(raw * 100) / 100, pass: raw >= min });
      }
    }
  }
  return results;
}

/** Human-readable report; failures first. */
export function formatReport(results: ContrastResult[]): string {
  const failed = results.filter((r) => !r.pass);
  const lines = failed.map(
    (r) =>
      `  FAIL [${r.theme}] ${r.kind} ${r.fg} on ${r.bg}: ${r.error ?? `${r.ratio.toFixed(2)}:1`} (needs ${r.min}:1)`,
  );
  const themes = new Set(results.map((r) => r.theme)).size;
  lines.push(
    `${results.length - failed.length}/${results.length} contrast pairs pass across ${themes} themes.`,
  );
  return lines.join('\n');
}
