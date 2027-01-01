import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  composite,
  contrastRatio,
  formatHex,
  formatOklch,
  inGamut,
  maxChroma,
  oklchToRgb,
  parseColor,
  relativeLuminance,
  rgbToOklch,
} from '../src/color.ts';

const close = (actual: number, expected: number, epsilon = 0.01) =>
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `${actual} is not within ${epsilon} of ${expected}`,
  );

describe('contrastRatio (WCAG 2)', () => {
  it('is 21:1 for black on white and 1:1 for a colour on itself', () => {
    assert.equal(contrastRatio('#000000', '#ffffff'), 21);
    assert.equal(contrastRatio('#3d66d0', '#3d66d0'), 1);
  });

  it('is symmetric', () => {
    assert.equal(contrastRatio('#767676', '#ffffff'), contrastRatio('#ffffff', '#767676'));
  });

  it('matches published reference ratios', () => {
    // #767676 is the lightest grey that passes 4.5:1 on white; #777777 just fails.
    close(contrastRatio('#767676', '#ffffff'), 4.54);
    close(contrastRatio('#777777', '#ffffff'), 4.48);
    close(contrastRatio('#0000ff', '#ffffff'), 8.59);
    close(contrastRatio('#ff0000', '#ffffff'), 4.0);
  });

  it('composites a translucent foreground over the background', () => {
    // #80 alpha is 128/255, so black over white composites to 127/255 = #7f7f7f.
    assert.equal(contrastRatio('#00000080', '#ffffff'), contrastRatio('#7f7f7f', '#ffffff'));
  });

  it('rejects a translucent background', () => {
    assert.throws(() => contrastRatio('#000000', '#ffffff80'), /opaque/);
  });
});

describe('relativeLuminance', () => {
  it('is 0 for black, 1 for white, and uses the sRGB transfer curve', () => {
    assert.equal(relativeLuminance({ r: 0, g: 0, b: 0, alpha: 1 }), 0);
    assert.equal(relativeLuminance({ r: 1, g: 1, b: 1, alpha: 1 }), 1);
    close(relativeLuminance({ r: 0.5, g: 0.5, b: 0.5, alpha: 1 }), 0.2158, 0.001);
  });
});

describe('OKLCH conversion', () => {
  it('converts the CSS Color 4 reference values', () => {
    // sRGB red is oklch(0.628 0.2577 29.23).
    const red = rgbToOklch({ r: 1, g: 0, b: 0, alpha: 1 });
    close(red.l, 0.628, 0.001);
    close(red.c, 0.2577, 0.001);
    close(red.h, 29.23, 0.05);
    assert.equal(formatHex(oklchToRgb({ l: 0.628, c: 0.2577, h: 29.23, alpha: 1 })), '#ff0000');
  });

  it('round-trips sRGB through OKLCH', () => {
    for (const hex of ['#3d66d0', '#16389e', '#f5f7fa', '#1a1c20', '#ffcc00']) {
      assert.equal(formatHex(oklchToRgb(parseColor(hex))), hex);
    }
  });

  it('gives achromatic colours zero chroma and hue', () => {
    const grey = parseColor('#808080');
    assert.ok(grey.c < 1e-4);
    assert.equal(grey.h, 0);
  });

  it('clips out-of-gamut colours to sRGB', () => {
    const rgb = oklchToRgb({ l: 0.7, c: 0.4, h: 150, alpha: 1 });
    for (const v of [rgb.r, rgb.g, rgb.b]) assert.ok(v >= 0 && v <= 1);
  });
});

describe('gamut', () => {
  it('detects colours inside and outside sRGB', () => {
    assert.ok(inGamut({ l: 0.5, c: 0.05, h: 260, alpha: 1 }));
    assert.ok(!inGamut({ l: 0.9, c: 0.3, h: 260, alpha: 1 }));
  });

  it('maxChroma returns the gamut boundary', () => {
    for (const [l, h] of [
      [0.54, 265],
      [0.9, 70],
      [0.3, 150],
      [0.985, 27],
    ] as const) {
      const c = maxChroma(l, h);
      assert.ok(inGamut({ l, c, h, alpha: 1 }, 0), `boundary at L${l} H${h} is in gamut`);
      assert.ok(!inGamut({ l, c: c + 0.005, h, alpha: 1 }, 0), `just past the boundary is out`);
    }
  });
});

describe('parseColor / formatOklch', () => {
  it('parses hex forms', () => {
    assert.deepEqual(parseColor('#fff'), parseColor('#ffffff'));
    assert.equal(parseColor('#ffffff80').alpha, 128 / 255);
    assert.equal(parseColor('#FFF').l, parseColor('#fff').l);
  });

  it('parses oklch() with numbers, percentages and alpha', () => {
    assert.deepEqual(parseColor('oklch(0.54 0.17 265)'), { l: 0.54, c: 0.17, h: 265, alpha: 1 });
    assert.deepEqual(parseColor('oklch(54% 0.17 265deg / 50%)'), {
      l: 0.54,
      c: 0.17,
      h: 265,
      alpha: 0.5,
    });
    assert.deepEqual(parseColor('oklch( 0.54 0.17 265 / 0.5 )'), {
      l: 0.54,
      c: 0.17,
      h: 265,
      alpha: 0.5,
    });
    // Rejected in linear time, not after heavy backtracking.
    const start = performance.now();
    assert.throws(() => parseColor(`oklch(. . .${' '.repeat(50_000)}`));
    assert.ok(performance.now() - start < 200);
  });

  it('rejects other syntaxes', () => {
    for (const bad of ['red', 'rgb(0 0 0)', '#12', 'oklch(0.5 0.1)', '']) {
      assert.throws(() => parseColor(bad), /Unsupported colour/);
    }
  });

  it('formats with stable rounding and optional alpha', () => {
    assert.equal(
      formatOklch({ l: 0.54321, c: 0.17049, h: 265.04, alpha: 1 }),
      'oklch(0.543 0.17 265)',
    );
    assert.equal(formatOklch({ l: 0.2, c: 0, h: 0, alpha: 0.5 }), 'oklch(0.2 0 0 / 0.5)');
  });

  it('composite() blends with straight alpha', () => {
    const out = composite({ r: 0, g: 0, b: 0, alpha: 0.25 }, { r: 1, g: 1, b: 1, alpha: 1 });
    assert.deepEqual(out, { r: 0.75, g: 0.75, b: 0.75, alpha: 1 });
  });
});
