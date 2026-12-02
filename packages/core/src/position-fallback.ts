/**
 * JavaScript positioning for engines without CSS anchor positioning (TDD §11, ADR-003).
 *
 * `OverlayController` imports this module dynamically on first open, and only when
 * `CSS.supports('anchor-name: --a')` is false, so engines with anchor positioning never load
 * it. Budget: 1.5 KB min + brotli.
 *
 * @module
 */

/**
 * Where the panel goes relative to the anchor, in logical terms. The panel aligns with the
 * anchor's start edge on the other axis (CSS `position-area: block-end span-inline-end`).
 */
export type Placement = 'block-end' | 'block-start' | 'inline-end' | 'inline-start';

/** Options for {@link autoPosition}. */
export interface PositionOptions {
  /** Preferred placement. Default `block-end` (below, in horizontal writing). */
  placement?: Placement;
  /** Gap between anchor and panel in px. Default 4. */
  offset?: number;
}

/** The rectangle fields {@link computePosition} needs. */
type Rect = Pick<DOMRect, 'top' | 'right' | 'bottom' | 'left'>;

/** Distance kept from the viewport edges. */
const MARGIN = 8;

/**
 * Computes the panel's viewport position. Tries the preferred placement, then flips on the
 * block axis, then on the inline axis (alignment), and finally shifts the result to stay
 * `8px` inside the viewport. Pure, so it is unit-testable.
 *
 * @param a - Anchor rectangle.
 * @param w - Panel width.
 * @param h - Panel height.
 * @param vw - Viewport width.
 * @param vh - Viewport height.
 * @param placement - Preferred placement.
 * @param offset - Gap between anchor and panel.
 * @param rtl - Right-to-left inline direction.
 * @returns The panel's top-left corner, in viewport px.
 */
export function computePosition(
  a: Rect,
  w: number,
  h: number,
  vw: number,
  vh: number,
  placement: Placement = 'block-end',
  offset = 4,
  rtl = false,
): { x: number; y: number } {
  const block = placement[0] === 'b';
  const atEnd = placement.endsWith('end');
  let best: { x: number; y: number } | undefined;
  for (const alignEnd of [false, true]) {
    for (const flip of [false, true]) {
      const end = atEnd !== flip;
      // Physical right/bottom for the side, and for the alignment edge.
      const right = (block ? alignEnd : end) !== rtl;
      const p = block
        ? { x: right ? a.right - w : a.left, y: end ? a.bottom + offset : a.top - h - offset }
        : {
            x: right ? a.right + offset : a.left - w - offset,
            y: alignEnd ? a.bottom - h : a.top,
          };
      best ??= p;
      if (p.x >= MARGIN && p.y >= MARGIN && p.x + w <= vw - MARGIN && p.y + h <= vh - MARGIN) {
        return p;
      }
    }
  }
  const clamp = (v: number, size: number, max: number) =>
    Math.max(MARGIN, Math.min(v, max - size - MARGIN));
  return { x: clamp(best!.x, w, vw), y: clamp(best!.y, h, vh) };
}

/**
 * Keeps `panel` next to `anchor` while it is open: one read of both rectangles per animation
 * frame, then one `translate` write. Listens to capture-phase `scroll`, `resize` and a
 * `ResizeObserver` on both elements until the returned cleanup runs.
 *
 * @param anchor - The element to place the panel against.
 * @param panel - The open `[popover]` panel.
 * @param options - Placement and offset.
 * @returns Cleanup: stops tracking and removes the inline styles.
 */
export function autoPosition(
  anchor: Element,
  panel: HTMLElement,
  { placement, offset }: PositionOptions = {},
): () => void {
  const style = panel.style;
  Object.assign(style, { position: 'fixed', inset: '0 auto auto 0', margin: '0' });
  let frame = 0;
  const update = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      const a = anchor.getBoundingClientRect();
      const p = panel.getBoundingClientRect();
      const root = document.documentElement;
      const rtl = getComputedStyle(anchor).direction === 'rtl';
      const { x, y } = computePosition(
        a,
        p.width,
        p.height,
        root.clientWidth,
        root.clientHeight,
        placement,
        offset,
        rtl,
      );
      style.translate = `${x}px ${y}px`;
    });
  };
  const observer = new ResizeObserver(update);
  observer.observe(anchor);
  observer.observe(panel);
  const opts = { capture: true, passive: true };
  addEventListener('scroll', update, opts);
  addEventListener('resize', update, opts);
  update();
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    removeEventListener('scroll', update, opts);
    removeEventListener('resize', update, opts);
    Object.assign(style, { position: '', inset: '', margin: '', translate: '' });
  };
}
