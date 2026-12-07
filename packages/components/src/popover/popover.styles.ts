import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// The panel is a popover in the top layer, placed against the trigger wrapper with CSS anchor
// positioning (TDD §11): on the preferred side, aligned with the trigger's start edge, flipped
// to the other side (then the other alignment) when there is no room. The `self-*` areas
// follow the panel's own direction (inherited from the host), so `dir="rtl"` mirrors them;
// plain logical areas would follow the top layer's containing block, which is always LTR.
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
    position-area: self-block-end span-self-inline-end;
    position-try-fallbacks: flip-block, flip-inline;
    inset: auto;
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

  :host([placement='block-start']) [part='panel'] {
    position-area: self-block-start span-self-inline-end;
  }

  :host([placement^='inline']) [part='panel'] {
    position-try-fallbacks: flip-inline, flip-block;
    margin-block: 0;
    margin-inline: var(--ui-space-1);
  }

  :host([placement='inline-end']) [part='panel'] {
    position-area: self-inline-end span-self-block-end;
  }

  :host([placement='inline-start']) [part='panel'] {
    position-area: self-inline-start span-self-block-end;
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
