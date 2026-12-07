import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// The panel is a popover in the top layer, placed against the trigger wrapper with CSS anchor
// positioning (TDD §11): on the preferred side, aligned with the trigger's start edge, flipped
// to the other side (then the other alignment) when there is no room. Areas are physical and
// mirrored with `:host(:dir(rtl))`: logical areas would follow the top layer's containing
// block (always LTR), and Firefox resolves `self-*` areas and alignment against it too. Each
// rule pins the panel to the trigger's edges of its area with physical insets (0 on that side,
// auto on the other) instead of `justify-self`/`align-self`: Firefox leaves a panel with all
// auto insets at its static position, and ignores alignment in spanning areas under RTL. The
// flip fallbacks swap the insets with the area. Assumes a horizontal writing mode.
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

  :host([placement^='inline']) [part='panel'] {
    position-try-fallbacks: flip-inline, flip-block;
    margin-block: 0;
    margin-inline: var(--ui-space-1);
  }

  :host([placement='inline-end']) [part='panel'] {
    position-area: right span-bottom;
    inset: 0 auto auto 0;
  }

  :host([placement='inline-start']) [part='panel'] {
    position-area: left span-bottom;
    inset: 0 0 auto auto;
  }

  :host(:dir(rtl)[placement='inline-end']) [part='panel'] {
    position-area: left span-bottom;
    inset: 0 0 auto auto;
  }

  :host(:dir(rtl)[placement='inline-start']) [part='panel'] {
    position-area: right span-bottom;
    inset: 0 auto auto 0;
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
