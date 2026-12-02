import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).
// min-inline-size: 24px is the WCAG 2.5.8 target size.

export default css`
  :host {
    display: inline-block;
    vertical-align: middle;
    --_h: var(--ui-control-height-md);
    --_pad: var(--ui-space-inline-md);
    --_font: var(--ui-font-label-md);
    --_bg: var(--ui-color-action-secondary-bg);
    --_hover: var(--ui-color-action-secondary-bg-hover);
    --_fg: var(--ui-color-action-secondary-fg);
    --_border: var(--ui-color-action-secondary-border);
  }

  [part='control'] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--ui-button-gap, var(--ui-space-2));
    inline-size: 100%;
    min-block-size: var(--ui-button-height, var(--_h));
    min-inline-size: 24px;
    padding-block: 0;
    padding-inline: var(--ui-button-padding-inline, var(--_pad));
    border: var(--ui-border-width) solid var(--_border);
    border-radius: var(--ui-button-radius, var(--ui-radius-control));
    background: var(--_bg);
    color: var(--_fg);
    font: var(--_font);
    text-decoration: none;
    cursor: pointer;
    transition: background-color var(--ui-motion-duration-fast) var(--ui-motion-ease-standard);
  }

  [part='control']:hover {
    background: var(--_hover);
  }

  ${focusRing('[part="control"]')}

  [part='prefix'],
  [part='suffix'],
  .spinner {
    display: inline-flex;
    font-size: var(--ui-icon-size-md);
  }

  :host([variant='primary']) {
    --_bg: var(--ui-button-primary-bg, var(--ui-color-action-primary-bg));
    --_hover: var(--ui-color-action-primary-bg-hover);
    --_fg: var(--ui-button-primary-fg, var(--ui-color-action-primary-fg));
  }

  :host([variant='danger']) {
    --_bg: var(--ui-button-danger-bg, var(--ui-color-action-danger-bg));
    --_hover: var(--ui-color-action-danger-bg-hover);
    --_fg: var(--ui-button-danger-fg, var(--ui-color-action-danger-fg));
  }

  :host([variant='tertiary']),
  :host([variant='ghost']) {
    --_bg: transparent;
    --_hover: var(--ui-color-action-ghost-bg-hover);
    --_fg: var(--ui-color-action-ghost-fg);
  }

  :host([variant='tertiary']) {
    --_fg: var(--ui-color-text-link);
  }

  :host(:not([variant='secondary'])) {
    --_border: transparent;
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
    cursor: not-allowed;
    opacity: var(--ui-opacity-disabled);
  }

  :disabled,
  :host([loading]) [part='control'] {
    background: var(--_bg);
  }

  :host([loading]) [part='control'] {
    cursor: progress;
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
