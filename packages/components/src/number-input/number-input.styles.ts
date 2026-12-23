import { css } from 'lit';

// The field box follows ui-input: the focus ring is on the box while the inner input has
// focus (text inputs always match :focus-visible when focused). The stepper buttons sit at the
// inline end and are pointer targets of at least 24 × 24 px.
export default css`
  :host {
    display: block;
    --_h: var(--ui-control-height-md);
    --_pad: var(--ui-space-inline-md);
    --_font: var(--ui-font-body-md);
    --_border: var(--ui-number-input-border-color, var(--ui-color-border-default));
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

  [part='field'] {
    display: flex;
    align-items: center;
    gap: var(--ui-space-1);
    min-block-size: var(--ui-number-input-height, var(--_h));
    padding-inline: var(--_pad) var(--ui-space-1);
    border: var(--ui-border-width) solid var(--_border);
    border-radius: var(--ui-number-input-radius, var(--ui-radius-control));
    background: var(--ui-number-input-bg, var(--ui-color-control-bg));
    cursor: text;
  }

  [part='field']:hover {
    --_border: var(--ui-color-border-strong);
  }

  [part='field']:focus-within {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: var(--ui-focus-ring-offset);
  }

  [part='control'] {
    flex: 1;
    min-inline-size: 0;
    /* A percentage width lets the field shrink below the input's intrinsic size, so it
       reflows at 320 CSS px (WCAG 1.4.10); flex still sets the used width. */
    inline-size: 100%;
    align-self: stretch;
    padding: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: inherit;
    font: var(--_font);
    font-variant-numeric: tabular-nums;
  }

  [part='control']::placeholder {
    color: var(--ui-color-text-muted);
    opacity: 1;
  }

  [part='prefix'],
  [part='suffix'] {
    display: inline-flex;
    color: var(--ui-color-text-muted);
  }

  button {
    display: inline-flex;
    flex: none;
    min-inline-size: 24px;
    min-block-size: 24px;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: transparent;
    color: var(--ui-color-text-muted);
    font-size: var(--ui-icon-size-md);
    cursor: pointer;
  }

  button:hover:enabled {
    background: var(--ui-color-action-ghost-bg-hover);
    color: var(--ui-color-text-default);
  }

  button:disabled {
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  [part='icon'] {
    inline-size: 1em;
    block-size: 1em;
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

  :host([disabled]) [part='field'],
  :host(:disabled) [part='field'] {
    background: var(--ui-color-control-bg-disabled);
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  :host([readonly]) [part='field'] {
    background: var(--ui-color-surface-sunken);
  }

  @media (forced-colors: active) {
    [part='field'] {
      border-color: FieldText;
    }

    [part='field']:focus-within {
      outline-color: Highlight;
    }

    button {
      color: ButtonText;
    }

    button:disabled {
      color: GrayText;
    }

    :host(:state(user-invalid)) [part='field'] {
      border-style: double;
      border-width: 3px;
    }

    :host([disabled]) [part='field'],
    :host(:disabled) [part='field'] {
      border-color: GrayText;
      color: GrayText;
    }
  }
`;
