import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './skeleton.styles.js';

/** Shape of a skeleton. */
export type SkeletonVariant = 'text' | 'block' | 'circle';

/**
 * A placeholder in the shape of content that is still loading: lines of text, a block (an
 * image, a chart, a card) or a circle (an avatar). It pulses gently, and stays still under
 * `prefers-reduced-motion`.
 *
 * Skeletons are hidden from screen readers. Mark the region that is loading with
 * `aria-busy="true"` and give it a visually hidden "Loading" text, or announce when it is
 * ready, so screen-reader users know what is happening.
 *
 * Size a block with CSS (`inline-size`, `block-size`) and a circle with `--ui-skeleton-size`;
 * text lines follow the surrounding font.
 *
 * @tag ui-skeleton
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr full
 * @reserve display: block; min-block-size: 1lh
 * @cssprop --ui-skeleton-color - Colour of the placeholder. Defaults to `--ui-color-border-subtle`.
 * @cssprop --ui-skeleton-radius - Corner radius of lines and blocks. Defaults to `--ui-radius-sm` (lines) and `--ui-radius-md` (blocks).
 * @cssprop --ui-skeleton-size - Diameter of a circle. Defaults to `--ui-space-8`.
 */
export class UiSkeleton extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    variant: { reflect: true },
    lines: { type: Number, reflect: true },
  };

  /** Shape: lines of `text`, a `block` or a `circle`. */
  variant: SkeletonVariant = 'text';

  /** Number of text lines; the last of several is shorter. Only for `text`. */
  lines = 1;

  override render() {
    const count = this.variant === 'text' ? Math.max(1, Math.floor(this.lines) || 1) : 0;
    return html`<div aria-hidden="true">
      ${count ? Array.from({ length: count }, () => html`<span></span>`) : nothing}
    </div>`;
  }
}
