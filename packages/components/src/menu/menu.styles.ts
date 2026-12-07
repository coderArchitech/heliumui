import { css } from 'lit';

// The menu is a popover in the top layer, placed against the trigger wrapper with CSS anchor
// positioning (TDD §11): below the trigger (or above it), aligned with its inline-start edge,
// flipped when there is no room. Areas are physical and mirrored with `:host(:dir(rtl))`, as
// ui-popover: logical areas follow the top layer's containing block (always LTR), and Firefox
// resolves `self-*` areas against it too. Assumes a horizontal writing mode.
// `justify-self` is physical too, per direction (`left` in LTR, `right` in RTL), keeping the
// panel against the trigger's inline-start edge: Firefox resolves `self-start` against the
// top layer's LTR containing block, which put RTL panels at x = 0. `align-self`
// (`self-start` below, `self-end` above) keeps it from stretching across the area now that
// the insets are 0.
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
    position-area: bottom span-right;
    justify-self: left;
    align-self: self-start;
    position-try-fallbacks: flip-block, flip-inline;
    /* 0, not auto: Firefox keeps auto insets at the static position instead of the area. */
    inset: 0;
    box-sizing: border-box;
    min-inline-size: max(anchor-size(inline), var(--ui-menu-min-width, 10rem));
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
    position-area: bottom span-left;
    justify-self: right;
    align-self: self-start;
  }

  :host([placement='block-start']) [part='panel'] {
    position-area: top span-right;
    justify-self: left;
    align-self: self-end;
  }

  :host(:dir(rtl)[placement='block-start']) [part='panel'] {
    position-area: top span-left;
    justify-self: right;
    align-self: self-end;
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
