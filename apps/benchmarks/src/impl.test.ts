import { describe, expect, test } from 'vitest';

import { median, pairedRatioInterval } from './impl.ts';

describe('pairedRatioInterval', () => {
  test('uses the sign-test ranks: 6th and 16th of 21 ratios at 95%', () => {
    // Ratios 1.00, 1.01, …, 1.20 in shuffled pair order.
    const base = Array.from({ length: 21 }, () => 100);
    const pr = [...Array(21).keys()].map((i) => 100 + ((i * 8) % 21));
    const { median: m, low, high } = pairedRatioInterval(pr, base);
    expect(m).toBeCloseTo(1.1);
    expect(low).toBeCloseTo(1.05);
    expect(high).toBeCloseTo(1.15);
  });

  test('cancels drift that both builds share, which the medians alone do not', () => {
    // The machine slows down over the run; the PR is exactly 2% slower in every pair.
    const base = Array.from({ length: 21 }, (_, i) => 50 + i * 3);
    const pr = base.map((v) => v * 1.02);
    const { low, high } = pairedRatioInterval(pr, base);
    expect(low).toBeCloseTo(1.02);
    expect(high).toBeCloseTo(1.02);
    expect(median(pr) / median(base)).toBeCloseTo(1.02);
  });

  test('a slower build has its whole interval above 1', () => {
    const base = [20, 22, 19, 25, 21, 20, 23, 24, 22, 20, 21];
    const pr = base.map((v, i) => v * (1.2 + (i % 3) * 0.02));
    expect(pairedRatioInterval(pr, base).low).toBeGreaterThan(1.15);
  });

  test('falls back to the range below six pairs, and rejects unpaired input', () => {
    expect(pairedRatioInterval([2, 3, 4], [1, 1, 1])).toEqual({ median: 3, low: 2, high: 4 });
    expect(() => pairedRatioInterval([1, 2], [1])).toThrow();
  });
});
