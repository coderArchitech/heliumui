import { css } from 'lit';

// The tooltip is a manual popover in the top layer, placed against the trigger wrapper with
// CSS anchor positioning (TDD §11), above the trigger by default and flipped when there is no
// room. Physical `anchor()` insets, mirrored with `:host(:dir(rtl))`, as in ui-popover (Firefox
// gets `position-area` wrong under RTL); the block placements centre on the trigger with
// `anchor(center)` and a -50% translate. It stays hoverable (WCAG 1.4.13), so it takes
// pointer events.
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
    inset: auto auto anchor(top) anchor(center);
    translate: -50% 0;
    position-try-fallbacks: flip-block;
    box-sizing: border-box;
    inline-size: max-content;
    max-inline-size: min(var(--ui-tooltip-max-width, 20rem), calc(100vw - 2 * var(--ui-space-2)));
    margin: 0;
    margin-block: var(--ui-space-1);
    padding-block: var(--ui-space-1);
    padding-inline: var(--ui-space-2);
    border: var(--ui-border-width) solid var(--ui-tooltip-bg, var(--ui-color-surface-inverse));
    border-radius: var(--ui-tooltip-radius, var(--ui-radius-sm));
    background: var(--ui-tooltip-bg, var(--ui-color-surface-inverse));
    color: var(--ui-tooltip-color, var(--ui-color-text-inverse));
    font: var(--ui-font-body-sm);
    overflow-wrap: break-word;
  }

  :host([placement='block-end']) [part='panel'] {
    inset: anchor(bottom) auto auto anchor(center);
  }

  :host([placement^='inline']) [part='panel'] {
    translate: 0 -50%;
    position-try-fallbacks: flip-inline;
    margin-block: 0;
    margin-inline: var(--ui-space-1);
  }

  :host([placement='inline-end']) [part='panel'],
  :host(:dir(rtl)[placement='inline-start']) [part='panel'] {
    inset: anchor(center) auto auto anchor(right);
  }

  :host([placement='inline-start']) [part='panel'],
  :host(:dir(rtl)[placement='inline-end']) [part='panel'] {
    inset: anchor(center) anchor(left) auto auto;
  }

  @media (forced-colors: active) {
    [part='panel'] {
      border-color: CanvasText;
    }
  }
`;
