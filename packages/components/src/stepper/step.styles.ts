import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

export default css`
  :host {
    display: flex;
    flex: 1 1 0;
    align-items: flex-start;
    gap: var(--ui-space-gap-sm);
    min-inline-size: 0;
    font: var(--ui-font-body-md);
  }

  :host(:last-child) {
    flex: 0 0 auto;
  }

  [part='control'] {
    display: flex;
    align-items: flex-start;
    gap: var(--ui-space-gap-sm);
    min-block-size: var(--ui-space-8);
    padding: var(--ui-space-1);
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: none;
    color: var(--ui-color-text-default);
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  [part='control']:hover:enabled {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  [part='control']:disabled {
    color: var(--ui-color-text-disabled);
    cursor: default;
  }

  [part='indicator'] {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: var(--ui-space-6);
    block-size: var(--ui-space-6);
    border: calc(var(--ui-border-width) * 2) solid var(--ui-color-border-strong);
    border-radius: 50%;
    color: var(--ui-color-text-muted);
    font: var(--ui-font-label-sm);
    font-weight: var(--ui-font-weight-medium);
  }

  :host(:state(current)) [part='indicator'],
  :host([status='complete']) [part='indicator'] {
    border-color: var(--ui-color-action-primary-bg);
    background: var(--ui-color-action-primary-bg);
    color: var(--ui-color-action-primary-fg);
  }

  :host([status='error']) [part='indicator'] {
    border-color: var(--ui-color-action-danger-bg);
    background: var(--ui-color-action-danger-bg);
    color: var(--ui-color-action-danger-fg);
  }

  :host(:state(current)) [part='label'] {
    font-weight: var(--ui-font-weight-medium);
  }

  .text {
    display: flex;
    flex-direction: column;
    min-inline-size: 0;
    /* The name's first line centred on the indicator. */
    margin-block-start: calc((var(--ui-space-6) - 1lh) / 2);
  }

  [part='description'] {
    color: var(--ui-color-text-muted);
    font: var(--ui-font-body-sm);
  }

  :host([status='error']) [part='description'] {
    color: var(--ui-color-text-danger);
  }

  [part='connector'] {
    flex: 1 1 var(--ui-space-4);
    min-inline-size: var(--ui-space-4);
    /* Level with the centre of the indicator. */
    margin-block-start: calc(var(--ui-space-1) + var(--ui-space-3));
    border-block-start: var(--ui-border-width) solid var(--ui-color-border-strong);
  }

  :host([status='complete']) [part='connector'] {
    border-color: var(--ui-color-action-primary-bg);
  }

  :host(:last-child) [part='connector'] {
    display: none;
  }

  /* Vertical: the connector runs down from the indicator to the next step. */
  :host(:state(vertical)) {
    flex-direction: column;
    align-items: stretch;
    gap: 0;
  }

  :host(:state(vertical)) [part='connector'] {
    flex: 1 0 var(--ui-space-4);
    min-inline-size: 0;
    margin-block-start: 0;
    margin-inline-start: calc(var(--ui-space-1) + var(--ui-space-3) - 0.5px);
    border-block-start: 0;
    border-inline-start: var(--ui-border-width) solid var(--ui-color-border-strong);
  }

  ${focusRing('[part="control"]')}

  @media (forced-colors: active) {
    [part='indicator'],
    [part='connector'] {
      border-color: CanvasText;
    }

    :host(:state(current)) [part='indicator'],
    :host([status='complete']) [part='indicator'],
    :host([status='error']) [part='indicator'] {
      border-color: Highlight;
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }

    [part='control']:disabled {
      color: GrayText;
    }
  }
`;
