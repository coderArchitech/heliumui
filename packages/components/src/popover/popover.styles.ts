import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// The panel is a popover in the top layer, placed against the trigger wrapper with CSS anchor
// positioning (TDD §11): on the preferred side, aligned with the trigger's start edge, flipped
// to the other side (then the other alignment) when there is no room. Each placement pins two
// physical insets to the trigger's edges with `anchor()` (the other two stay auto), mirrored
// with `:host(:dir(rtl))` rules. Not `position-area`: Firefox gets its inline geometry wrong
// under RTL (the panel lands at the viewport's left edge whatever the alignment), and logical
// areas follow the top layer's always-LTR containing block. The flip fallbacks mirror the
// `anchor()` insets. Assumes a horizontal writing mode.
export default css`
  :host {
    display: inline-block;
  }

  .anchor {
    anchor-name: --ui-anchor;
    display: inline-block;
  }

  [part='panel'] {
    position-anchor: --ui-anchor;
    inset: anchor(bottom) auto auto anchor(left);
    position-try-fallbacks: flip-block, flip-inline;
    box-sizing: border-box;
    max-inline-size: min(var(--ui-popover-max-width, 24rem), calc(100vw - 2 * var(--ui-space-2)));
    margin: 0;
    margin-block: var(--ui-space-1);
    padding: var(--ui-popover-padding, var(--ui-space-inset-md));
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-popover-radius, var(--ui-radius-surface));
    background: var(--ui-popover-bg, var(--ui-color-surface-overlay));
    box-shadow: var(--ui-elevation-overlay);
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
  }

  :host(:dir(rtl)) [part='panel'] {
    inset: anchor(bottom) anchor(right) auto auto;
  }

  :host([placement='block-start']) [part='panel'] {
    inset: auto auto anchor(top) anchor(left);
  }

  :host(:dir(rtl)[placement='block-start']) [part='panel'] {
    inset: auto anchor(right) anchor(top) auto;
  }

  :host([placement^='inline']) [part='panel'] {
    position-try-fallbacks: flip-inline, flip-block;
    margin-block: 0;
    margin-inline: var(--ui-space-1);
  }

  :host([placement='inline-end']) [part='panel'] {
    inset: anchor(top) auto auto anchor(right);
  }

  :host([placement='inline-start']) [part='panel'] {
    inset: anchor(top) anchor(left) auto auto;
  }

  :host(:dir(rtl)[placement='inline-end']) [part='panel'] {
    inset: anchor(top) anchor(left) auto auto;
  }

  :host(:dir(rtl)[placement='inline-start']) [part='panel'] {
    inset: anchor(top) auto auto anchor(right);
  }

  ${focusRing('[part="panel"]')}

  [part='label'] {
    margin-block-end: var(--ui-space-2);
    font: var(--ui-font-heading-sm);
  }

  @media (forced-colors: active) {
    [part='panel'] {
      border-color: CanvasText;
    }
  }
`;
