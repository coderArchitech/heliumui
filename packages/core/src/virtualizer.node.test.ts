// Node tests for the windowing math of VirtualizerController (TDD §19, ADR-011).
import { describe, expect, test } from 'vitest';

import { MAX_SIZE, computeRange } from './virtualizer.js';

describe('computeRange', () => {
  test('the top of the list renders the visible items plus overscan after them', () => {
    expect(computeRange({ scrollTop: 0, viewport: 100, count: 1000, itemSize: 20 })).toEqual({
      start: 0,
      end: 10,
      offset: 0,
      size: 20_000,
    });
  });

  test('scrolled: floor(scrollTop / itemSize) with 5 items of overscan each way', () => {
    const range = computeRange({ scrollTop: 1010, viewport: 100, count: 1000, itemSize: 20 });
    expect(range).toEqual({ start: 45, end: 61, offset: 900, size: 20_000 });
  });

  test('overscan is configurable and clamped to the list', () => {
    expect(
      computeRange({ scrollTop: 19_900, viewport: 100, count: 1000, itemSize: 20, overscan: 2 }),
    ).toEqual({ start: 993, end: 1000, offset: 19_860, size: 20_000 });
  });

  test('a short list renders every item', () => {
    expect(computeRange({ scrollTop: 0, viewport: 500, count: 3, itemSize: 40 })).toEqual({
      start: 0,
      end: 3,
      offset: 0,
      size: 120,
    });
  });

  test('an empty list or an unmeasured viewport', () => {
    expect(computeRange({ scrollTop: 0, viewport: 500, count: 0, itemSize: 40 })).toEqual({
      start: 0,
      end: 0,
      offset: 0,
      size: 0,
    });
    expect(computeRange({ scrollTop: 0, viewport: 0, count: 100, itemSize: 40 }).end).toBe(5);
  });

  test('an item size below 1 px counts as 1 px', () => {
    expect(computeRange({ scrollTop: 0, viewport: 10, count: 100, itemSize: 0 }).end).toBe(15);
  });

  test('past MAX_SIZE the spacer is capped and the position scaled', () => {
    const count = 1_000_000;
    const itemSize = 36; // 36 million px, past every browser's limit
    const viewport = 360;
    const top = computeRange({ scrollTop: 0, viewport, count, itemSize });
    expect(top.size).toBe(MAX_SIZE);
    expect(top.start).toBe(0);
    const bottom = computeRange({ scrollTop: MAX_SIZE - viewport, viewport, count, itemSize });
    expect(bottom.end).toBe(count);
    // The last item ends exactly at the bottom of the scroller.
    expect(bottom.offset + (count - bottom.start) * itemSize).toBeCloseTo(MAX_SIZE, 0);
    const middle = computeRange({
      scrollTop: (MAX_SIZE - viewport) / 2,
      viewport,
      count,
      itemSize,
    });
    expect(middle.start).toBeGreaterThan(count / 2 - 20);
    expect(middle.start).toBeLessThan(count / 2);
  });
});
