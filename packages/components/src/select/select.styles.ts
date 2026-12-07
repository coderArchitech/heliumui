import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// The button is drawn like ui-input's field. The list is a popover in the top layer, placed
// against the button with CSS anchor positioning (TDD §11): below it and at least as wide,
// flipped above it when there is no room.
export default css`
  :host {
    display: block;
    --_h: var(--ui-control-height-md);
    --_pad: var(--ui-space-inline-md);
    --_font: var(--ui-font-body-md);
    --_border: var(--ui-select-border-color, var(--ui-color-border-default));
    color: var(--ui-color-text-default);
  }

  :host([size='sm']) {
    --_h: var(--ui-control-height-sm);
    --_pad: var(--ui-space-inline-sm);
    --_font: var(--ui-font-body-sm);
  }

  :host([size='lg']) {
    --_h: var(--ui-control-height-lg);
    --_pad: var(--ui-space-inline-lg);
  }

  [part='label'] {
    display: block;
    margin-block-end: var(--ui-space-1);
    font: var(--ui-font-label-md);
  }

  .required {
    margin-inline-start: var(--ui-space-1);
    color: var(--ui-color-text-danger);
  }

  [part='control'] {
    anchor-name: --ui-anchor;
    display: flex;
    align-items: center;
    gap: var(--ui-space-2);
    inline-size: 100%;
    min-block-size: var(--ui-select-height, var(--_h));
    padding-block: 0;
    padding-inline: var(--_pad);
    border: var(--ui-border-width) solid var(--_border);
    border-radius: var(--ui-select-radius, var(--ui-radius-control));
    background: var(--ui-select-bg, var(--ui-color-control-bg));
    color: inherit;
    font: var(--_font);
    text-align: start;
    cursor: pointer;
  }

  [part='control']:hover {
    --_border: var(--ui-color-border-strong);
  }

  ${focusRing('[part="control"]')}

  .value {
    flex: 1;
    min-inline-size: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .value[data-placeholder] {
    color: var(--ui-color-text-muted);
  }

  [part='icon'] {
    flex: none;
    color: var(--ui-color-text-muted);
    font-size: var(--ui-icon-size-md);
    transition: transform var(--ui-motion-duration-fast) var(--ui-motion-ease-standard);
  }

  :host(:state(open)) [part='icon'] {
    transform: rotate(180deg);
  }

  [part='panel'] {
    position-anchor: --ui-anchor;
    /* Physical and mirrored below: logical areas follow the top layer's containing block
       (always LTR), and Firefox resolves self-* areas against it too. justify-self: self-start keeps
       the panel against the trigger in its own direction (Firefox puts RTL panels at the far edge
       by default and ignores left/right here). */
    position-area: bottom span-right;
    justify-self: self-start;
    align-self: self-start;
    position-try-fallbacks: flip-block;
    /* 0, not auto: Firefox keeps auto insets at the static position instead of the area. */
    inset: 0;
    box-sizing: border-box;
    min-inline-size: anchor-size(inline);
    max-block-size: var(--ui-select-panel-max-height, 20rem);
    margin: 0;
    margin-block: var(--ui-space-1);
    padding: var(--ui-space-1);
    overflow-y: auto;
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-radius-surface);
    background: var(--ui-color-surface-overlay);
    box-shadow: var(--ui-elevation-overlay);
    color: var(--ui-color-text-default);
    font: var(--_font);
  }

  :host(:dir(rtl)) [part='panel'] {
    position-area: bottom span-left;
    justify-self: self-start;
    align-self: self-start;
  }

  [part='hint'],
  [part='error'] {
    margin-block-start: var(--ui-space-1);
    font: var(--ui-font-body-sm);
  }

  [part='hint'] {
    color: var(--ui-color-text-muted);
  }

  [part='error'] {
    color: var(--ui-color-text-danger);
  }

  [part='error']:empty {
    margin-block-start: 0;
  }

  :host(:state(user-invalid)) {
    --_border: var(--ui-color-border-danger);
  }

  [part='control']:disabled {
    background: var(--ui-color-control-bg-disabled);
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  :host([readonly]) [part='control'] {
    background: var(--ui-color-surface-sunken);
    cursor: default;
  }

  @media (prefers-reduced-motion: reduce) {
    [part='icon'] {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    [part='control'] {
      border-color: ButtonText;
    }

    [part='panel'] {
      border-color: CanvasText;
    }

    :host(:state(user-invalid)) [part='control'] {
      border-style: double;
      border-width: 3px;
    }

    [part='control']:disabled {
      border-color: GrayText;
      color: GrayText;
    }
  }
`;
