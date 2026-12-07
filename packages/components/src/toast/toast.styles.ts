import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// One notification in the region's stack: a surface with a variant-coloured stripe on the
// inline-start edge, the text, then the close button (at least 24 × 24 px, WCAG 2.5.8). It
// fades in with `@starting-style`; durations are motion tokens (0 ms under reduced motion).
export default css`
  :host {
    --_accent: var(--ui-toast-accent, var(--ui-color-feedback-info-border));
    box-sizing: border-box;
    display: flex;
    align-items: flex-start;
    gap: var(--ui-space-gap-md);
    inline-size: min(var(--ui-toast-width, 22rem), calc(100vw - 2 * var(--ui-space-4)));
    padding: var(--ui-space-inset-md);
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-inline-start: var(--ui-space-1) solid var(--_accent);
    border-radius: var(--ui-radius-surface);
    background: var(--ui-toast-bg, var(--ui-color-surface-overlay));
    box-shadow: var(--ui-elevation-overlay);
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
    pointer-events: auto;
    transition: opacity var(--ui-motion-duration-base) var(--ui-motion-ease-standard);
  }

  @starting-style {
    :host {
      opacity: 0;
    }
  }

  :host([variant='success']) {
    --_accent: var(--ui-toast-accent, var(--ui-color-feedback-success-border));
  }

  :host([variant='warning']) {
    --_accent: var(--ui-toast-accent, var(--ui-color-feedback-warning-border));
  }

  :host([variant='danger']) {
    --_accent: var(--ui-toast-accent, var(--ui-color-feedback-danger-border));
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

  [hidden] {
    display: none;
  }

  [part='control'] {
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
    font-size: var(--ui-icon-size-md);
    cursor: pointer;
  }

  [part='control']:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  ${focusRing('[part="control"]')}

  @media (forced-colors: active) {
    :host {
      border-color: CanvasText;
    }
  }
`;
