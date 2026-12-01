/**
 * CLI: `node scripts/check-contrast.ts`. Exits with code 1 when any pair in `pairs.json`
 * misses its threshold in any theme, or when a colour token is outside the sRGB gamut.
 * Runs in the `test` task and at the end of the build (TDD §6, FR-THEME-5).
 */
import { inGamut, type Oklch } from '../src/color.ts';

import { checkContrast, formatReport, type ContrastResult } from './contrast.ts';
import { loadModel, readPairs, THEMES, type TokenModel } from './resolve.ts';
import { dtcgToOklch } from './values.ts';

/** `colours[theme][path]` for every colour token (primitives and the theme's semantics). */
export function themeColours(model: TokenModel): Record<string, Record<string, Oklch>> {
  const colours: Record<string, Record<string, Oklch>> = {};
  for (const theme of THEMES) {
    const values: Record<string, Oklch> = {};
    for (const t of [...model.base, ...model.themes[theme]]) {
      if (t.type === 'color') values[t.path] = dtcgToOklch(t.value);
    }
    colours[theme] = values;
  }
  return colours;
}

/** Colour tokens outside sRGB: they would render differently per browser and screen. */
export function outOfGamut(model: TokenModel): string[] {
  const all = [...model.base, ...Object.values(model.themes).flat()];
  return [
    ...new Set(
      all
        .filter((t) => t.type === 'color' && !inGamut(dtcgToOklch(t.value), 1e-3))
        .map((t) => t.path),
    ),
  ];
}

export async function runContrastCheck(model?: TokenModel): Promise<ContrastResult[]> {
  const m = model ?? (await loadModel());
  const results = checkContrast(themeColours(m), readPairs());
  const gamut = outOfGamut(m);
  console.log(formatReport(results));
  for (const path of gamut) console.log(`  FAIL ${path} is outside the sRGB gamut`);
  if (gamut.length || results.some((r) => !r.pass)) throw new Error('Contrast check failed.');
  return results;
}

if (import.meta.main) {
  await runContrastCheck().catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
