import { css } from 'lit';

// The menu is a popover in the top layer, placed against the trigger wrapper with CSS anchor
// positioning (TDD §11): below the trigger (or above it), aligned with its inline-start edge,
// flipped when there is no room. Areas are physical and mirrored with `:host(:dir(rtl))`, as
// ui-popover: logical areas follow the top layer's containing block (always LTR), and Firefox
// resolves `self-*` areas against it too. Assumes a horizontal writing mode.
// Each rule pins the panel with physical insets (0 on the sides that touch the trigger, auto
// on the others) instead of `justify-self`/`align-self`: Firefox keeps `inset: auto` panels at
// their static position, and ignores self alignment in spanning areas under RTL. The fallbacks
// flip the insets with the area.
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
    inset: 0 auto auto 0;
    position-try-fallbacks: flip-block, flip-inline;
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
    inset: 0 0 auto auto;
  }

  :host([placement='block-start']) [part='panel'] {
    position-area: top span-right;
    inset: auto auto 0 0;
  }

  :host(:dir(rtl)[placement='block-start']) [part='panel'] {
    position-area: top span-left;
    inset: auto 0 0 auto;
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
