import { css } from 'lit';

// The tooltip is a manual popover in the top layer, placed against the trigger wrapper with
// CSS anchor positioning (TDD §11), above the trigger by default and flipped when there is no
// room. Areas are physical and mirrored with `:host(:dir(rtl))`, as in ui-popover (logical and
// `self-*` areas don't follow the tooltip's direction in every browser). It stays hoverable
// (WCAG 1.4.13), so it takes pointer events.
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
    position-area: top;
    justify-self: anchor-center;
    align-self: self-end;
    position-try-fallbacks: flip-block, flip-inline;
    /* 0, not auto: Firefox keeps auto insets at the static position instead of the area. */
    inset: 0;
    box-sizing: border-box;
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
    position-area: bottom;
    align-self: self-start;
  }

  :host([placement^='inline']) [part='panel'] {
    align-self: anchor-center;
    position-try-fallbacks: flip-inline, flip-block;
    margin-block: 0;
    margin-inline: var(--ui-space-1);
  }

  :host([placement='inline-end']) [part='panel'] {
    position-area: right;
    justify-self: self-start;
  }

  :host([placement='inline-start']) [part='panel'] {
    position-area: left;
    justify-self: self-end;
  }

  :host(:dir(rtl)[placement='inline-end']) [part='panel'] {
    position-area: left;
    justify-self: self-start;
  }

  :host(:dir(rtl)[placement='inline-start']) [part='panel'] {
    position-area: right;
    justify-self: self-end;
  }

  @media (forced-colors: active) {
    [part='panel'] {
      border-color: CanvasText;
    }
  }
`;
