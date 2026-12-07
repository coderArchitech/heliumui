import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// The panel is a popover in the top layer, placed against the trigger wrapper with CSS anchor
// positioning (TDD §11): on the preferred side, aligned with the trigger's start edge, flipped
// to the other side (then the other alignment) when there is no room. Areas are physical and
// mirrored with `:host(:dir(rtl))`: logical areas would follow the top layer's containing
// block (always LTR), and Firefox resolves `self-*` areas against it too. `justify-self` keeps
// the panel against the trigger inside its area, in the panel's own direction (`self-start`,
// `self-end`): Firefox's default alignment puts RTL panels at the far edge, and it ignores the
// physical `left`/`right` values here. Assumes a horizontal writing mode.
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
    justify-self: self-start;
    align-self: self-start;
    position-try-fallbacks: flip-block, flip-inline;
    /* 0, not auto: Firefox keeps auto insets at the static position instead of the area. */
    inset: 0;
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
    position-area: bottom span-left;
    justify-self: self-start;
    align-self: self-start;
  }

  :host([placement='block-start']) [part='panel'] {
    position-area: top span-right;
    justify-self: self-start;
    align-self: self-end;
  }

  :host(:dir(rtl)[placement='block-start']) [part='panel'] {
    position-area: top span-left;
    justify-self: self-start;
    align-self: self-end;
  }

  :host([placement^='inline']) [part='panel'] {
    position-try-fallbacks: flip-inline, flip-block;
    margin-block: 0;
    margin-inline: var(--ui-space-1);
  }

  :host([placement='inline-end']) [part='panel'] {
    position-area: right span-bottom;
    justify-self: self-start;
    align-self: self-start;
  }

  :host([placement='inline-start']) [part='panel'] {
    position-area: left span-bottom;
    justify-self: self-end;
    align-self: self-start;
  }

  :host(:dir(rtl)[placement='inline-end']) [part='panel'] {
    position-area: left span-bottom;
    justify-self: self-start;
    align-self: self-start;
  }

  :host(:dir(rtl)[placement='inline-start']) [part='panel'] {
    position-area: right span-bottom;
    justify-self: self-end;
    align-self: self-start;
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
