import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// The drop zone is a dashed box holding one full-size native button, so the whole zone is the
// pointer and keyboard target. The file list sits below it; each row is name (wrapped, never
// truncated), status, an optional progress bar and the row's buttons at the inline end.
export default css`
  :host {
    display: block;
    --_border: var(--ui-file-upload-border-color, var(--ui-color-border-default));
    color: var(--ui-color-text-default);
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
    border: var(--ui-border-width) dashed var(--_border);
    border-radius: var(--ui-file-upload-radius, var(--ui-radius-control));
    background: var(--ui-file-upload-bg, var(--ui-color-control-bg));
  }

  [part='field']:hover,
  :host(:state(dragging)) [part='field'] {
    --_border: var(--ui-color-border-strong);
  }

  :host(:state(dragging)) [part='field'] {
    border-style: solid;
    background: var(--ui-color-surface-sunken);
  }

  [part='control'] {
    display: flex;
    inline-size: 100%;
    min-block-size: var(--ui-space-16);
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--ui-space-2);
    padding: var(--ui-space-inset-md);
    border: 0;
    border-radius: inherit;
    background: transparent;
    color: var(--ui-color-text-muted);
    font: var(--ui-font-body-md);
    cursor: pointer;
  }

  ${focusRing('[part="control"]')}

  [part='control']:disabled {
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  [part='icon'] {
    inline-size: var(--ui-icon-size-lg);
    block-size: var(--ui-icon-size-lg);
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

  [part='body'] {
    display: grid;
    gap: var(--ui-space-1);
    margin: var(--ui-space-2) 0 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    column-gap: var(--ui-space-2);
    padding-block: var(--ui-space-1);
    padding-inline: var(--ui-space-inline-sm) var(--ui-space-1);
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-radius-sm);
    font: var(--ui-font-body-sm);
  }

  /* Long names wrap, anywhere if they have no spaces, so the full name is always visible
     (WCAG 1.4.12, 1.4.10; pre-audit PA-05). */
  .name {
    font: var(--ui-font-label-sm);
    overflow-wrap: anywhere;
  }

  .status {
    display: inline-flex;
    grid-column: 1;
    align-items: center;
    gap: var(--ui-space-1);
    color: var(--ui-color-text-muted);
  }

  li[data-status='done'] .status {
    color: var(--ui-color-text-success);
  }

  li[data-status='error'] .status,
  li[data-status='rejected'] .status {
    color: var(--ui-color-text-danger);
  }

  .actions {
    display: flex;
    grid-column: 2;
    grid-row: 1 / span 3;
    gap: var(--ui-space-1);
  }

  progress {
    grid-column: 1;
    inline-size: 100%;
    block-size: var(--ui-space-1);
    border: 0;
    border-radius: var(--ui-radius-full);
    background: var(--ui-color-surface-sunken);
    appearance: none;
  }

  progress::-webkit-progress-bar {
    border-radius: inherit;
    background: var(--ui-color-surface-sunken);
  }

  progress::-webkit-progress-value {
    border-radius: inherit;
    background: var(--ui-color-action-primary-bg);
  }

  progress::-moz-progress-bar {
    border-radius: inherit;
    background: var(--ui-color-action-primary-bg);
  }

  .actions button {
    display: inline-flex;
    min-inline-size: 24px;
    min-block-size: 24px;
    align-items: center;
    justify-content: center;
    padding-inline: var(--ui-space-2);
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: transparent;
    color: var(--ui-color-text-default);
    font: var(--ui-font-label-sm);
    cursor: pointer;
  }

  .actions .remove {
    padding: 0;
    color: var(--ui-color-text-muted);
    font-size: var(--ui-icon-size-md);
  }

  .actions button:hover:enabled {
    background: var(--ui-color-action-ghost-bg-hover);
    color: var(--ui-color-text-default);
  }

  ${focusRing('.actions button')}

  .actions button:disabled {
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  :host(:state(user-invalid)) {
    --_border: var(--ui-color-border-danger);
  }

  :host([disabled]) [part='field'],
  :host(:disabled) [part='field'] {
    background: var(--ui-color-control-bg-disabled);
  }

  @media (forced-colors: active) {
    [part='field'] {
      border-color: ButtonText;
    }

    :host(:state(dragging)) [part='field'] {
      border-color: Highlight;
    }

    [part='control'],
    .actions button {
      color: ButtonText;
    }

    [part='control']:disabled,
    .actions button:disabled {
      color: GrayText;
    }

    :host(:state(user-invalid)) [part='field'] {
      border-style: double;
      border-width: 3px;
    }

    li {
      border-color: CanvasText;
    }
  }
`;
