/**
 * `announce()` live-region service (TDD §12 "Live announcements").
 *
 * @module
 */

/** How urgently a screen reader should read the message. */
export type Politeness = 'polite' | 'assertive';

/** Options for {@link announce}. */
export interface AnnounceOptions {
  /** `polite` (default) waits for the user to be idle; `assertive` interrupts. */
  politeness?: Politeness;
}

import { placeInModal } from './modal.js';

const regions: Partial<Record<Politeness, HTMLElement>> = {};

/**
 * Returns the live region for `politeness`, creating it on demand, in `document.body` or, while
 * a modal is open, in the topmost modal (outside it, the region would be inert).
 */
function region(politeness: Politeness): HTMLElement {
  let el = regions[politeness];
  if (!el) {
    el = document.createElement('div');
    el.setAttribute('aria-live', politeness);
    el.setAttribute('aria-atomic', 'true');
    el.dataset.uiAnnouncer = politeness;
    // Visually hidden. Set through CSSOM, which a strict style-src CSP allows.
    Object.assign(el.style, {
      position: 'absolute',
      inlineSize: '1px',
      blockSize: '1px',
      margin: '-1px',
      padding: '0',
      border: '0',
      overflow: 'hidden',
      clipPath: 'inset(50%)',
      whiteSpace: 'nowrap',
    });
    regions[politeness] = el;
  }
  placeInModal(el);
  return el;
}

/**
 * Reads `message` to screen-reader users through one of two visually hidden live regions
 * (`polite` and `assertive`) in `document.body`. The regions are created on the first call,
 * in the document rather than a shadow root, for the most reliable screen-reader support.
 * While a modal dialog is open they move into it (its `live` slot), because everything
 * outside a modal is inert.
 *
 * The region is cleared and the text set on the next frame, so the same message announced
 * twice is read twice. Does nothing where there is no `document` (SSR).
 *
 * ```ts
 * announce('3 files uploaded');
 * announce('Connection lost', { politeness: 'assertive' });
 * ```
 *
 * @param message - Plain text to read.
 * @param options - Politeness.
 * @returns A promise that resolves once the text is in the live region.
 */
export function announce(
  message: string,
  { politeness = 'polite' }: AnnounceOptions = {},
): Promise<void> {
  if (typeof document === 'undefined' || !document.body) return Promise.resolve();
  const el = region(politeness);
  el.textContent = '';
  return new Promise((resolve) =>
    requestAnimationFrame(() => {
      el.textContent = message;
      resolve();
    }),
  );
}
