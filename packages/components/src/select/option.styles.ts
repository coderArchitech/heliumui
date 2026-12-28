import { css } from 'lit';

// The host is the focusable option (roving tabindex from the select while its list is open),
// so focus and hover are drawn on the host. Rows are at least 24px high (WCAG 2.5.8). Only the
// selected option draws the check mark (long lists lay out one SVG, not one per row); the
// others keep its space, so the labels line up.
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
    inline-size: 1em;
    font-size: var(--ui-icon-size-sm);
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
      forced-color-adjust: none;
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
