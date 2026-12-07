import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).
// The dismiss button is at least 24 × 24 px (WCAG 2.5.8).

export default css`
  :host {
    --_bg: var(--ui-color-feedback-info-bg);
    --_fg: var(--ui-color-feedback-info-fg);
    --_border: var(--ui-color-feedback-info-border);
    display: flex;
    align-items: flex-start;
    gap: var(--ui-space-gap-md);
    padding: var(--ui-alert-padding, var(--ui-space-inset-md));
    border: var(--ui-border-width) solid var(--ui-alert-border-color, var(--_border));
    border-radius: var(--ui-alert-radius, var(--ui-radius-surface));
    background: var(--ui-alert-bg, var(--_bg));
    color: var(--ui-alert-color, var(--_fg));
    font: var(--ui-font-body-md);
  }

  :host([variant='success']) {
    --_bg: var(--ui-color-feedback-success-bg);
    --_fg: var(--ui-color-feedback-success-fg);
    --_border: var(--ui-color-feedback-success-border);
  }

  :host([variant='warning']) {
    --_bg: var(--ui-color-feedback-warning-bg);
    --_fg: var(--ui-color-feedback-warning-fg);
    --_border: var(--ui-color-feedback-warning-border);
  }

  :host([variant='danger']) {
    --_bg: var(--ui-color-feedback-danger-bg);
    --_fg: var(--ui-color-feedback-danger-fg);
    --_border: var(--ui-color-feedback-danger-border);
  }

  [part='icon'] {
    display: inline-flex;
    flex: none;
    font-size: 1.25em;
  }

  .content {
    display: flex;
    flex-direction: column;
    gap: var(--ui-space-gap-sm);
    flex: 1;
    min-inline-size: 0;
  }

  [part='label'] {
    font-weight: var(--ui-font-weight-semibold);
  }

  [part='actions'] {
    display: flex;
    flex-wrap: wrap;
    gap: var(--ui-space-gap-sm);
  }

  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    inline-size: 24px;
    block-size: 24px;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  button:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  ${focusRing('button')}

  @media (forced-colors: active) {
    :host {
      border-color: CanvasText;
    }
  }
`;
