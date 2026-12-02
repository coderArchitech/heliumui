import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseColor } from '../src/color.ts';
import { runContrastCheck, themeColours } from '../scripts/check-contrast.ts';
import { checkContrast, formatReport } from '../scripts/contrast.ts';
import { loadModel, readPairs, THEMES, type PairsFile } from '../scripts/resolve.ts';

const pairs: PairsFile = {
  thresholds: { default: { text: 4.5, ui: 3 }, strict: { text: 7, ui: 4.5 } },
  pairs: [
    { kind: 'text', fg: 'fg', bg: ['bg'] },
    { kind: 'ui', fg: 'border', bg: ['bg'] },
  ],
};
const theme = (fg: string, border: string) => ({
  fg: parseColor(fg),
  border: parseColor(border),
  bg: parseColor('#ffffff'),
});

describe('checkContrast', () => {
  it('passes at the threshold and fails just below it', () => {
    const [text, ui] = checkContrast({ default: theme('#767676', '#949494') }, pairs);
    assert.equal(text!.pass, true); // 4.54:1
    assert.equal(ui!.pass, true); // 3.03:1
    const [text2, ui2] = checkContrast({ default: theme('#777777', '#959595') }, pairs);
    assert.equal(text2!.pass, false); // 4.48:1
    assert.equal(ui2!.pass, false); // 2.99:1
  });

  it('uses per-theme thresholds and falls back to default', () => {
    const results = checkContrast(
      { light: theme('#767676', '#949494'), strict: theme('#767676', '#949494') },
      pairs,
    );
    assert.deepEqual(
      results.map((r) => [r.theme, r.kind, r.min, r.pass]),
      [
        ['light', 'text', 4.5, true],
        ['light', 'ui', 3, true],
        ['strict', 'text', 7, false],
        ['strict', 'ui', 4.5, false],
      ],
    );
  });

  it('reports a missing token as a failure', () => {
    const [result] = checkContrast({ default: { bg: parseColor('#ffffff') } }, pairs);
    assert.equal(result!.pass, false);
    assert.match(result!.error!, /missing fg/);
    assert.match(formatReport([result!]), /FAIL \[default\] text fg on bg: missing fg/);
  });
});

describe('shipped tokens', () => {
  it('every pair passes in every theme', async () => {
    const model = await loadModel();
    const results = checkContrast(themeColours(model), readPairs());
    const failed = results.filter((r) => !r.pass);
    assert.deepEqual(failed, [], formatReport(results));
    assert.deepEqual([...new Set(results.map((r) => r.theme))], [...THEMES]);
  });

  it('the check fails the run when a token regresses', async () => {
    const model = await loadModel();
    const light = model.themes.light.map((t) =>
      t.path === 'color.text.muted'
        ? { ...t, value: { colorSpace: 'oklch', components: [0.8, 0, 0] } }
        : t,
    );
    const log = console.log;
    console.log = () => {};
    try {
      await assert.rejects(
        runContrastCheck({ ...model, themes: { ...model.themes, light } }),
        /Contrast check failed/,
      );
    } finally {
      console.log = log;
    }
  });
});
