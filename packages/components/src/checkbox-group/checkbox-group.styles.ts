import { css } from 'lit';

// Label and hint above the checkboxes, error below, with the same tokens as the other form
// controls. The group draws no border: it is a labelled list, not a box.
export default css`
  :host {
    display: block;
    color: var(--ui-color-text-default);
  }

  [part='label'] {
    font: var(--ui-font-label-md);
  }

  .required {
    margin-inline-start: var(--ui-space-1);
    color: var(--ui-color-text-danger);
  }

  [part='hint'],
  [part='error'] {
    margin-block-start: var(--ui-space-1);
    font: var(--ui-font-body-sm);
  }

  [part='hint'] {
    color: var(--ui-color-text-muted);
  }

  [part='body'] {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--ui-checkbox-group-gap, var(--ui-space-2));
    margin-block-start: var(--ui-space-2);
  }

  :host([orientation='horizontal']) [part='body'] {
    flex-direction: row;
    flex-wrap: wrap;
    column-gap: var(--ui-checkbox-group-gap, var(--ui-space-4));
  }

  [part='error'] {
    color: var(--ui-color-text-danger);
  }

  [part='error']:empty {
    margin-block-start: 0;
  }

  /* Colour alone does not mark the invalid group in forced colours: the error gets a rule. */
  @media (forced-colors: active) {
    :host(:state(user-invalid)) [part='error'] {
      padding-inline-start: var(--ui-space-2);
      border-inline-start: calc(2 * var(--ui-border-width)) solid CanvasText;
    }
  }
`;
