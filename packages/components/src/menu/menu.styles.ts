import { css } from 'lit';

// The menu is a popover in the top layer, placed against the trigger wrapper with CSS anchor
// positioning (TDD §11): below the trigger (or above it), aligned with its inline-start edge,
// flipped when there is no room. Each placement pins two physical insets to the trigger's
// edges with `anchor()` (the other two stay auto), mirrored with `:host(:dir(rtl))`, as
// ui-popover. Not `position-area`: Firefox puts RTL panels at the viewport's left edge
// whatever the alignment, and logical areas follow the top layer's always-LTR containing
// block. The flip fallbacks mirror the `anchor()` insets. Assumes a horizontal writing mode.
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
    min-inline-size: max(anchor-size(inline), var(--ui-menu-min-width, 10rem));
    max-inline-size: calc(100vw - 2 * var(--ui-space-2));
    max-block-size: var(--ui-menu-panel-max-height, 20rem);
    margin: 0;
    margin-block: var(--ui-space-1);
    padding: var(--ui-space-1);
    overflow-y: auto;
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-radius-surface);
    background: var(--ui-color-surface-overlay);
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

  ::slotted(ui-divider) {
    margin-block: var(--ui-space-1);
  }

  @media (forced-colors: active) {
    [part='panel'] {
      border-color: CanvasText;
    }
  }
`;
