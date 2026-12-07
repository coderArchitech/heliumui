import { css } from 'lit';

// The host is the focusable option (roving tabindex from the select while its list is open),
// so focus and hover are drawn on the host. Rows are at least 24px high (WCAG 2.5.8); the
// check mark keeps its space when hidden, so the labels line up.
export default css`
  :host {
    display: flex;
    align-items: center;
    gap: var(--ui-space-2);
    min-block-size: max(24px, var(--ui-control-height-sm));
    padding-inline: var(--ui-space-2);
    border-radius: var(--ui-radius-sm);
    color: var(--ui-color-text-default);
    cursor: pointer;
    outline: none;
  }

  :host(:hover),
  :host(:focus) {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  :host(:focus-visible) {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: calc(-1 * var(--ui-focus-ring-width));
  }

  [part='icon'] {
    display: inline-flex;
    flex: none;
    font-size: var(--ui-icon-size-sm);
    visibility: hidden;
  }

  :host(:state(selected)) [part='icon'] {
    visibility: visible;
  }

  [part='label'] {
    flex: 1;
    min-inline-size: 0;
  }

  :host([disabled]) {
    background: none;
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  @media (forced-colors: active) {
    :host(:hover),
    :host(:focus) {
      background: Highlight;
      color: HighlightText;
    }

    :host(:focus-visible) {
      outline-color: CanvasText;
    }

    :host([disabled]) {
      background: none;
      color: GrayText;
    }
  }
`;
