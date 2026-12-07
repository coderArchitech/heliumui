import { css } from 'lit';

// The menu is a popover in the top layer, placed against the trigger wrapper with CSS anchor
// positioning (TDD §11): below the trigger (or above it), aligned with its inline-start edge,
// flipped when there is no room. Areas are physical and mirrored with `:host(:dir(rtl))`, as
// ui-popover: logical areas follow the top layer's containing block (always LTR), and Firefox
// resolves `self-*` areas against it too. Assumes a horizontal writing mode.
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
    position-try-fallbacks: flip-block, flip-inline;
    inset: auto;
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
  }

  :host([placement='block-start']) [part='panel'] {
    position-area: top span-right;
    justify-self: left;
  }

  :host(:dir(rtl)[placement='block-start']) [part='panel'] {
    position-area: top span-left;
    justify-self: right;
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
