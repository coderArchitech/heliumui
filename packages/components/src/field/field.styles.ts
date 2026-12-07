import { css } from 'lit';

// The field draws no box: the slotted control keeps its own look. Label, hint and error use the
// same tokens as ui-input, so a native control in a field lines up with the ui-* controls.
export default css`
  :host {
    display: block;
    --_gap: var(--ui-field-gap, var(--ui-space-1));
    color: var(--ui-color-text-default);
  }

  [part='label'] {
    margin-block-end: var(--_gap);
    font: var(--ui-font-label-md);
    cursor: default;
  }

  .required {
    margin-inline-start: var(--ui-space-1);
    color: var(--ui-color-text-danger);
  }

  [part='hint'],
  :host(:state(user-invalid)) [part='error'] {
    margin-block-start: var(--_gap);
  }

  [part='hint'],
  [part='error'] {
    font: var(--ui-font-body-sm);
  }

  [part='hint'] {
    color: var(--ui-color-text-muted);
  }

  [part='error'] {
    color: var(--ui-color-text-danger);
  }

  /* Colour alone does not mark the error in forced colours: it gets a leading rule. */
  @media (forced-colors: active) {
    :host(:state(user-invalid)) [part='error'] {
      padding-inline-start: var(--ui-space-2);
      border-inline-start: calc(2 * var(--ui-border-width)) solid CanvasText;
    }
  }
`;
