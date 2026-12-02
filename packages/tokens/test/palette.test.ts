import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { inGamut } from '../src/color.ts';
import { LIGHTNESS, STEPS, tonalScale } from '../src/scale.ts';
import { buildPalette, PALETTE_FILE } from '../scripts/palette.ts';

describe('primitive palette', () => {
  it('src/primitive/color.json is up to date with scripts/palette.ts', () => {
    const onDisk = JSON.parse(readFileSync(PALETTE_FILE, 'utf8'));
    assert.deepEqual(
      onDisk,
      buildPalette(),
      'Run `node scripts/palette.ts` and commit the result.',
    );
  });
});

describe('tonalScale', () => {
  it('has 12 steps with fixed, strictly decreasing lightness', () => {
    assert.equal(STEPS.length, 12);
    const ls = STEPS.map((s) => LIGHTNESS[s]);
    for (let i = 1; i < ls.length; i++) assert.ok(ls[i]! < ls[i - 1]!);
  });

  it('keeps the seed hue, never exceeds the seed chroma and stays in sRGB', () => {
    for (let h = 0; h < 360; h += 15) {
      for (const c of [0.02, 0.12, 0.37]) {
        const scale = tonalScale({ c, h });
        for (const step of STEPS) {
          const color = scale[step];
          assert.equal(color.h, h);
          assert.ok(color.c <= c);
          assert.ok(inGamut(color, 1e-3), `h${h} c${c} step ${step} out of gamut`);
        }
      }
    }
  });
});
