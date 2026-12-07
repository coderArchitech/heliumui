import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// Same label, hint and error layout as ui-input. The native textarea is the box.
export default css`
  :host {
    display: block;
    --_pad-inline: var(--ui-space-inline-md);
    --_font: var(--ui-font-body-md);
    --_border: var(--ui-textarea-border-color, var(--ui-color-border-default));
    color: var(--ui-color-text-default);
  }

  :host([size='sm']) {
    --_pad-inline: var(--ui-space-inline-sm);
    --_font: var(--ui-font-body-sm);
  }

  :host([size='lg']) {
    --_pad-inline: var(--ui-space-inline-lg);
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
    display: block;
    inline-size: 100%;
    min-block-size: var(--ui-control-height-md);
    max-block-size: var(--ui-textarea-max-height, none);
    margin: 0;
    padding-block: var(--ui-space-2);
    padding-inline: var(--_pad-inline);
    border: var(--ui-border-width) solid var(--_border);
    border-radius: var(--ui-textarea-radius, var(--ui-radius-control));
    background: var(--ui-textarea-bg, var(--ui-color-control-bg));
    color: inherit;
    font: var(--_font);
    resize: vertical;
  }

  :host([resize='none']) [part='control'],
  :host([resize='auto']) [part='control'] {
    resize: none;
  }

  [part='control']:hover {
    --_border: var(--ui-color-border-strong);
  }

  ${focusRing('[part="control"]')}

  [part='control']::placeholder {
    color: var(--ui-color-text-muted);
    opacity: 1;
  }

  .below {
    display: flex;
    gap: var(--ui-space-2);
    margin-block-start: var(--ui-space-1);
    font: var(--ui-font-body-sm);
    color: var(--ui-color-text-muted);
  }

  [part='hint'] {
    flex: 1;
  }

  [part='count'] {
    margin-inline-start: auto;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  [part='error'] {
    margin-block-start: var(--ui-space-1);
    color: var(--ui-color-text-danger);
    font: var(--ui-font-body-sm);
  }

  [part='error']:empty {
    margin-block-start: 0;
  }

  :host(:state(user-invalid)) {
    --_border: var(--ui-color-border-danger);
  }

  :host([disabled]) [part='control'],
  :host(:disabled) [part='control'] {
    background: var(--ui-color-control-bg-disabled);
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  :host([readonly]) [part='control'] {
    background: var(--ui-color-surface-sunken);
  }

  @media (forced-colors: active) {
    [part='control'] {
      border-color: FieldText;
    }

    :host(:state(user-invalid)) [part='control'] {
      border-style: double;
      border-width: 3px;
    }

    :host([disabled]) [part='control'],
    :host(:disabled) [part='control'] {
      border-color: GrayText;
      color: GrayText;
    }
  }
`;
