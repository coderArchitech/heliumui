/**
 * `VirtualizerController` (TDD §7, §19, §25; ADR-011): windowing for long lists with a fixed
 * item size. The window math is a pure function ({@link computeRange}) that runs in Node; the
 * controller adds a passive, frame-batched scroll listener and a size observer.
 *
 * @module
 */
import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { ResizeController } from './resize.js';

/** The items to render and where to put them. */
export interface VirtualRange {
  /** First rendered item (overscan included). */
  start: number;
  /** One past the last rendered item. */
  end: number;
  /** Block offset of item `start` inside the spacer, in px. */
  offset: number;
  /** Block size of the spacer, in px: `count × itemSize`, capped at {@link MAX_SIZE}. */
  size: number;
}

/** Inputs of {@link computeRange}. */
export interface RangeInput {
  /** The scroller's `scrollTop`. */
  scrollTop: number;
  /** The scroller's visible block size. */
  viewport: number;
  /** Number of items. */
  count: number;
  /** Block size of every item, in px. */
  itemSize: number;
  /** Extra items rendered before and after the visible ones. Default 5 (TDD §19). */
  overscan?: number;
}

/**
 * The largest spacer the controller creates. Browsers stop scrolling (or rendering) past
 * about 17.9 million px (Firefox) and 33.5 million px (Chromium); beyond this size the scroll
 * position is scaled (TDD §19 "scaled scrolling").
 */
export const MAX_SIZE = 8_000_000;

/** The scale from the scroller's position to the virtual position: 1 unless the list is capped. */
const scaleOf = (total: number, size: number, viewport: number) =>
  total > size && size > viewport ? (total - viewport) / (size - viewport) : 1;

/**
 * The window for a scroll position: visible items `floor(scrollTop / itemSize)` onwards, plus
 * `overscan` each way. Pure, so it is tested in Node.
 */
export function computeRange(input: RangeInput): VirtualRange {
  const { count, viewport } = input;
  const itemSize = Math.max(1, input.itemSize);
  const overscan = input.overscan ?? 5;
  const total = count * itemSize;
  const size = Math.min(total, MAX_SIZE);
  const scale = scaleOf(total, size, viewport);
  const top = Math.min(Math.max(0, input.scrollTop * scale), Math.max(0, total - viewport));
  const first = Math.floor(top / itemSize);
  const start = Math.max(0, first - overscan);
  const end = Math.min(count, Math.ceil((top + viewport) / itemSize) + overscan);
  // Item `start` sits where the scroller shows it: the real scroll position, minus how far the
  // virtual position is into the window (equals `start × itemSize` when not scaled).
  const offset = Math.max(0, input.scrollTop - (top - start * itemSize));
  return { start, end: Math.max(start, end), offset, size };
}

/** Options for {@link VirtualizerController}. */
export interface VirtualizerOptions {
  /** The scroll container; evaluated after each update, so it may live in the shadow root. */
  scroller: () => HTMLElement | null | undefined;
  /** Number of items. */
  count: () => number;
  /** Block size of every item, in px. */
  itemSize: () => number;
  /** Extra items before and after the visible ones. Default 5. */
  overscan?: number;
}

/**
 * Renders only the items in view. Read {@link range} in `render()`: give a spacer element
 * `range.size` px and place items `range.start` to `range.end` at `range.offset`. The host
 * re-renders when the range changes (scrolling, resizing, a new count or item size).
 *
 * ```ts
 * readonly #virtual = new VirtualizerController(this, {
 *   scroller: () => this.renderRoot.querySelector('[part="body"]'),
 *   count: () => this.items.length,
 *   itemSize: () => 36,
 * });
 * ```
 */
export class VirtualizerController implements ReactiveController {
  readonly #host: ReactiveControllerHost & HTMLElement;
  readonly #options: VirtualizerOptions;
  #scroller: HTMLElement | undefined;
  #viewport = 0;
  #scrollTop = 0;
  #frame = 0;
  #range: VirtualRange = { start: 0, end: 0, offset: 0, size: 0 };

  /**
   * @param host - The component.
   * @param options - Scroller, count and item size.
   */
  constructor(host: ReactiveControllerHost & HTMLElement, options: VirtualizerOptions) {
    this.#host = host;
    this.#options = options;
    host.addController(this);
    // The viewport size, from the shared observer (a safe time to read layout).
    new ResizeController(host, {
      target: options.scroller,
      callback: (entry) => {
        this.#viewport = entry.contentRect.height;
        this.#measure();
      },
    });
  }

  /** The window for the current render. Before the viewport is measured it holds `overscan` items. */
  get range(): VirtualRange {
    return this.#range;
  }

  /** The window from the cached scroll position and viewport size (no layout read). */
  #compute(): VirtualRange {
    const { count, itemSize, overscan } = this.#options;
    return computeRange({
      scrollTop: this.#scrollTop,
      viewport: this.#viewport,
      count: count(),
      itemSize: itemSize(),
      overscan,
    });
  }

  /** Reads the scroll position (scroll and resize callbacks only); re-renders when the window moved. */
  #measure() {
    this.#scrollTop = this.#scroller?.scrollTop ?? 0;
    const next = this.#compute();
    const prev = this.#range;
    if (
      next.start !== prev.start ||
      next.end !== prev.end ||
      next.offset !== prev.offset ||
      next.size !== prev.size
    ) {
      this.#host.requestUpdate();
    }
  }

  #onScroll = () => {
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#measure();
    });
  };

  /**
   * Scrolls item `index` into view: to the block start (`start`), or only as far as needed
   * (`nearest`, the default).
   */
  scrollToIndex(index: number, align: 'start' | 'nearest' = 'nearest'): void {
    const scroller = this.#scroller;
    if (!scroller) return;
    const itemSize = Math.max(1, this.#options.itemSize());
    const total = this.#options.count() * itemSize;
    const scale = scaleOf(total, Math.min(total, MAX_SIZE), this.#viewport);
    const top = index * itemSize;
    const current = scroller.scrollTop * scale;
    let target = top;
    if (align === 'nearest') {
      if (top >= current && top + itemSize <= current + this.#viewport) return;
      if (top > current) target = top + itemSize - this.#viewport;
    }
    scroller.scrollTop = target / scale;
    this.#measure();
  }

  /** Before each render: a new count or item size changes the window without a scroll. */
  hostUpdate(): void {
    this.#range = this.#compute();
  }

  hostUpdated(): void {
    const scroller = this.#options.scroller() ?? undefined;
    if (scroller !== this.#scroller) {
      this.#scroller?.removeEventListener('scroll', this.#onScroll);
      scroller?.addEventListener('scroll', this.#onScroll, { passive: true });
      this.#scroller = scroller;
    }
  }

  hostDisconnected(): void {
    this.#scroller?.removeEventListener('scroll', this.#onScroll);
    this.#scroller = undefined;
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }
}
