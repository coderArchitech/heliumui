/**
 * 12-step tonal scale (TDD §6, brand themes step 2): fixed OKLCH lightness per step, the
 * seed's hue and chroma, chroma clamped to the sRGB gamut. The primitive palettes in
 * `src/primitive/color.json` are generated with this function (`scripts/palette.ts`), so a
 * runtime brand built from the default seed reproduces the shipped tokens exactly.
 */
import { maxChroma, type Oklch } from './color.ts';

/** Step names, lightest first. */
export const STEPS = [50, 100, 150, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type Step = (typeof STEPS)[number];

/** OKLCH lightness per step. Equal steps give near-equal WCAG contrast whatever the hue. */
export const LIGHTNESS: Record<Step, number> = {
  50: 0.985,
  100: 0.965,
  150: 0.935,
  200: 0.9,
  300: 0.83,
  400: 0.74,
  500: 0.64,
  600: 0.54,
  700: 0.47,
  800: 0.39,
  900: 0.28,
  950: 0.215,
};

/** Builds the scale. Chroma never exceeds the seed's, and never leaves sRGB at that step. */
export function tonalScale(seed: Pick<Oklch, 'c' | 'h'>): Record<Step, Oklch> {
  const scale = {} as Record<Step, Oklch>;
  for (const step of STEPS) {
    const l = LIGHTNESS[step];
    // Floor to 3 decimals so rounding in the CSS output cannot push a colour out of gamut.
    const c = Math.floor(Math.min(seed.c, maxChroma(l, seed.h) * 0.995) * 1000) / 1000;
    scale[step] = { l, c, h: +seed.h.toFixed(1), alpha: 1 };
  }
  return scale;
}
