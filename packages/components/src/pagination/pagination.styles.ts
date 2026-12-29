import { css } from 'lit';

// One row that wraps: the range, the page buttons (which wrap too, for 320 CSS px reflow), the
// page-size select. Buttons are at least 24px (WCAG 2.5.8; control height from tokens); the
// current page is filled. The chevrons of previous and next mirror in RTL.
export default css`
  :host {
    display: block;
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
  }

  nav {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--ui-space-2) var(--ui-space-4);
  }

  [part='label'] {
    color: var(--ui-color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  [part='body'] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--ui-space-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: max(24px, var(--ui-control-height-sm));
    min-block-size: max(24px, var(--ui-control-height-sm));
    padding-inline: var(--ui-space-2);
    border: 0;
    border-radius: var(--ui-radius-control);
    background: none;
    color: inherit;
    font: inherit;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
  }

  button:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  button:focus-visible,
  select:focus-visible {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: var(--ui-focus-ring-offset);
  }

  [aria-current='page'],
  [aria-current='page']:hover {
    background: var(--ui-pagination-current-bg, var(--ui-color-action-primary-bg));
    color: var(--ui-color-action-primary-fg);
  }

  [aria-disabled='true'],
  button:disabled {
    color: var(--ui-color-text-disabled);
    background: none;
    cursor: not-allowed;
  }

  .step svg {
    font-size: var(--ui-icon-size-md);
  }

  :host(:dir(rtl)) .step svg {
    transform: scaleX(-1);
  }

  .gap {
    min-inline-size: var(--ui-space-6);
    color: var(--ui-color-text-muted);
    text-align: center;
  }

  [part='field'] {
    display: inline-flex;
    align-items: center;
    gap: var(--ui-space-2);
    color: var(--ui-color-text-muted);
  }

  select {
    min-block-size: max(24px, var(--ui-control-height-sm));
    padding-inline: var(--ui-space-2);
    border: var(--ui-border-width) solid var(--ui-color-border-strong);
    border-radius: var(--ui-radius-control);
    background: var(--ui-color-control-bg);
    color: var(--ui-color-text-default);
    font: inherit;
  }

  @media (forced-colors: active) {
    [aria-current='page'],
    [aria-current='page']:hover {
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }

    [aria-disabled='true'],
    button:disabled {
      color: GrayText;
    }

    button:focus-visible,
    select:focus-visible {
      outline-color: Highlight;
    }
  }
`;
