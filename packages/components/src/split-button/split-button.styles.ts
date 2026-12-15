import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// Added to ui-menu's styles (the panel and its placement). Two native buttons joined into one
// unit with ui-button's look: the main button keeps the start corners, the menu button the end
// corners (logical radii, so they mirror in RTL). Bordered (secondary) buttons overlap by one
// border width; filled ones keep a hairline gap so they read as two buttons. The focused
// button is raised so its ring is not covered by its neighbour.
export default css`
  :host {
    vertical-align: middle;
    --_h: var(--ui-control-height-md);
    --_pad: var(--ui-space-inline-md);
    --_font: var(--ui-font-label-md);
    --_bg: var(--ui-color-action-secondary-bg);
    --_hover: var(--ui-color-action-secondary-bg-hover);
    --_fg: var(--ui-color-action-secondary-fg);
    --_border: var(--ui-color-action-secondary-border);
    --_r: var(--ui-split-button-radius, var(--ui-radius-control));
  }

  .anchor {
    display: inline-flex;
    vertical-align: top;
  }

  [part='control'],
  [part='trigger'] {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--ui-space-2);
    box-sizing: border-box;
    min-block-size: var(--_h);
    min-inline-size: 24px;
    margin: 0;
    padding-block: 0;
    padding-inline: var(--_pad);
    border: var(--ui-border-width) solid var(--_border);
    background: var(--_bg);
    color: var(--_fg);
    font: var(--_font);
    cursor: pointer;
    transition: background-color var(--ui-motion-duration-fast) var(--ui-motion-ease-standard);
  }

  [part='control'] {
    border-start-start-radius: var(--_r);
    border-end-start-radius: var(--_r);
  }

  [part='trigger'] {
    margin-inline-start: calc(-1 * var(--ui-border-width));
    padding-inline: var(--ui-space-2);
    border-start-end-radius: var(--_r);
    border-end-end-radius: var(--_r);
  }

  [part='control']:hover,
  [part='trigger']:hover {
    background: var(--_hover);
  }

  [part='control']:focus-visible,
  [part='trigger']:focus-visible {
    z-index: 1;
  }

  ${focusRing('[part="control"]')}
  ${focusRing('[part="trigger"]')}

  [part='prefix'],
  [part='icon'] {
    display: inline-flex;
    font-size: var(--ui-icon-size-md);
  }

  :host(:state(open)) [part='icon'] {
    transform: rotate(180deg);
  }

  :host([variant='primary']) {
    --_bg: var(--ui-color-action-primary-bg);
    --_hover: var(--ui-color-action-primary-bg-hover);
    --_fg: var(--ui-color-action-primary-fg);
  }

  :host([variant='danger']) {
    --_bg: var(--ui-color-action-danger-bg);
    --_hover: var(--ui-color-action-danger-bg-hover);
    --_fg: var(--ui-color-action-danger-fg);
  }

  :host([variant='primary']),
  :host([variant='danger']) {
    --_border: transparent;
  }

  :host([variant='primary']) [part='trigger'],
  :host([variant='danger']) [part='trigger'] {
    margin-inline-start: var(--ui-border-width);
  }

  :host([size='sm']) {
    --_h: var(--ui-control-height-sm);
    --_pad: var(--ui-space-inline-sm);
    --_font: var(--ui-font-label-sm);
  }

  :host([size='lg']) {
    --_h: var(--ui-control-height-lg);
    --_pad: var(--ui-space-inline-lg);
    --_font: var(--ui-font-label-lg);
  }

  :disabled {
    background: var(--_bg);
    cursor: not-allowed;
    opacity: var(--ui-opacity-disabled);
  }

  @media (forced-colors: active) {
    [part='control'],
    [part='trigger'] {
      border-color: ButtonText;
    }

    :disabled {
      border-color: GrayText;
      color: GrayText;
    }
  }
`;
