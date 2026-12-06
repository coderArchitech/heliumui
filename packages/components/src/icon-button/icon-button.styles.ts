import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).
// The smallest size is at least 24 × 24 px (WCAG 2.5.8) in every density.

export default css`
  :host {
    display: inline-block;
    vertical-align: middle;
    --_s: var(--ui-control-height-md);
    --_i: var(--ui-icon-size-md);
    --_bg: transparent;
    --_hover: var(--ui-color-action-ghost-bg-hover);
    --_fg: var(--ui-color-action-ghost-fg);
    --_border: transparent;
  }

  [part='control'] {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: var(--ui-icon-button-size, var(--_s));
    block-size: var(--ui-icon-button-size, var(--_s));
    min-inline-size: 24px;
    min-block-size: 24px;
    padding: 0;
    border: var(--ui-border-width) solid var(--_border);
    border-radius: var(--ui-icon-button-radius, var(--ui-radius-control));
    background: var(--_bg);
    color: var(--_fg);
    font-size: var(--ui-icon-button-icon-size, var(--_i));
    cursor: pointer;
    transition: background-color var(--ui-motion-duration-fast) var(--ui-motion-ease-standard);
  }

  [part='control']:hover {
    background: var(--_hover);
  }

  ${focusRing('[part="control"]')}

  [part='icon'],
  svg,
  ::slotted(*) {
    display: inline-flex;
    inline-size: 1em;
    block-size: 1em;
  }

  :host(:dir(rtl)) svg[data-flip] {
    transform: scaleX(-1);
  }

  .label {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  :host([variant='primary']) {
    --_bg: var(--ui-color-action-primary-bg);
    --_hover: var(--ui-color-action-primary-bg-hover);
    --_fg: var(--ui-color-action-primary-fg);
  }

  :host([variant='secondary']) {
    --_bg: var(--ui-color-action-secondary-bg);
    --_hover: var(--ui-color-action-secondary-bg-hover);
    --_fg: var(--ui-color-action-secondary-fg);
    --_border: var(--ui-color-action-secondary-border);
  }

  :host([variant='danger']) {
    --_bg: var(--ui-color-action-danger-bg);
    --_hover: var(--ui-color-action-danger-bg-hover);
    --_fg: var(--ui-color-action-danger-fg);
  }

  :host([size='sm']) {
    --_s: var(--ui-control-height-sm);
    --_i: var(--ui-icon-size-sm);
  }

  :host([size='lg']) {
    --_s: var(--ui-control-height-lg);
    --_i: var(--ui-icon-size-lg);
  }

  :disabled {
    cursor: not-allowed;
    opacity: var(--ui-opacity-disabled);
    background: var(--_bg);
  }

  @media (forced-colors: active) {
    [part='control'] {
      border-color: ButtonText;
    }

    :disabled {
      border-color: GrayText;
      color: GrayText;
    }
  }
`;
