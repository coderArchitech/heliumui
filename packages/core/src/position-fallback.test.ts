import { html } from 'lit';
import { describe, expect, test, vi } from 'vitest';
import { fixture } from 'test-utils/fixture';
import { autoPosition, computePosition } from './position-fallback.js';

/** An anchor rectangle at (left, top) of the given size. */
const rect = (left: number, top: number, width = 100, height = 20) => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});

const VW = 800;
const VH = 600;

describe('computePosition()', () => {
  test('places the panel below the anchor, aligned to its start edge', () => {
    expect(computePosition(rect(100, 100), 200, 50, VW, VH)).toEqual({ x: 100, y: 124 });
  });

  test('aligns to the right edge in RTL', () => {
    expect(computePosition(rect(300, 100), 200, 50, VW, VH, 'block-end', 4, true)).toEqual({
      x: 200,
      y: 124,
    });
  });

  test('honours block-start and the offset', () => {
    expect(computePosition(rect(100, 300), 200, 50, VW, VH, 'block-start', 10)).toEqual({
      x: 100,
      y: 240,
    });
  });

  test('flips to the other block side when the preferred side does not fit', () => {
    expect(computePosition(rect(100, 560), 200, 50, VW, VH)).toEqual({ x: 100, y: 506 });
  });

  test('flips the inline alignment when the start-aligned panel overflows', () => {
    expect(computePosition(rect(650, 100), 200, 50, VW, VH)).toEqual({ x: 550, y: 124 });
  });

  test('places inline-end to the right in LTR and to the left in RTL', () => {
    expect(computePosition(rect(100, 100), 200, 50, VW, VH, 'inline-end')).toEqual({
      x: 204,
      y: 100,
    });
    expect(computePosition(rect(400, 100), 200, 50, VW, VH, 'inline-end', 4, true)).toEqual({
      x: 196,
      y: 100,
    });
  });

  test('flips inline-start to the other side when there is no room', () => {
    expect(computePosition(rect(20, 100), 200, 50, VW, VH, 'inline-start')).toEqual({
      x: 124,
      y: 100,
    });
  });

  test('bottom-aligns an inline placement that would overflow the viewport bottom', () => {
    expect(computePosition(rect(100, 570, 100, 20), 200, 50, VW, VH, 'inline-end')).toEqual({
      x: 204,
      y: 540,
    });
  });

  test('shifts the preferred placement into the viewport when nothing fits', () => {
    expect(computePosition(rect(-50, 100), 900, 50, VW, VH)).toEqual({ x: 8, y: 124 });
    expect(computePosition(rect(100, 300), 200, 700, VW, VH)).toEqual({ x: 100, y: 8 });
  });
});

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

describe('autoPosition()', () => {
  async function setup() {
    const host = await fixture<HTMLDivElement>(html`
      <div>
        <button style="position: absolute; inset-block-start: 40px; inset-inline-start: 60px">
          Anchor
        </button>
        <div popover="manual" style="inline-size: 120px; block-size: 30px; padding: 0">Panel</div>
      </div>
    `);
    const anchor = host.querySelector('button')!;
    const panel = host.querySelector<HTMLElement>('[popover]')!;
    panel.showPopover();
    return { anchor, panel };
  }

  test('places the panel under the anchor with one translate per frame', async () => {
    const { anchor, panel } = await setup();
    const stop = autoPosition(anchor, panel, { offset: 6 });
    expect(panel.style.position).toBe('fixed');
    await nextFrame();
    const a = anchor.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    expect(p.left).toBeCloseTo(a.left, 0);
    expect(p.top).toBeCloseTo(a.bottom + 6, 0);
    stop();
  });

  test('follows the anchor when it moves and the window resizes or scrolls', async () => {
    const { anchor, panel } = await setup();
    const stop = autoPosition(anchor, panel);
    await nextFrame();
    anchor.style.insetInlineStart = '200px';
    dispatchEvent(new Event('scroll'));
    await nextFrame();
    expect(panel.getBoundingClientRect().left).toBeCloseTo(anchor.getBoundingClientRect().left, 0);
    anchor.style.insetInlineStart = '220px';
    dispatchEvent(new Event('resize'));
    await nextFrame();
    expect(panel.getBoundingClientRect().left).toBeCloseTo(anchor.getBoundingClientRect().left, 0);
    stop();
  });

  test('cleanup removes listeners, the observer and the inline styles', async () => {
    const { anchor, panel } = await setup();
    const remove = vi.spyOn(window, 'removeEventListener');
    const stop = autoPosition(anchor, panel);
    stop();
    expect(remove.mock.calls.map((c) => c[0]).sort()).toEqual(['resize', 'scroll']);
    expect(panel.style.position).toBe('');
    expect(panel.style.translate).toBe('');
    remove.mockRestore();
    const before = panel.style.cssText;
    dispatchEvent(new Event('resize'));
    await nextFrame();
    expect(panel.style.cssText).toBe(before);
  });
});
