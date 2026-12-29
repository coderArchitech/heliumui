import { css } from 'lit';

// A native table in a scroll container. Header cells are sticky at the block start, so they
// stay in view when the container scrolls (cap it with --ui-table-max-height). Row height
// follows the density tokens (--ui-row-height). Numbers align with tabular figures.
export default css`
  :host {
    display: block;
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
  }

  [part='body'] {
    max-block-size: var(--ui-table-max-height, none);
    overflow: auto;
    /* Keeps a focused row control clear of the sticky header row (WCAG 2.4.11). */
    scroll-padding-block-start: var(--ui-row-height);
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-radius-surface);
  }

  table {
    inline-size: 100%;
    border-collapse: separate;
    border-spacing: 0;
    font-variant-numeric: tabular-nums;
  }

  caption {
    padding: var(--ui-space-3);
    font: var(--ui-font-label-md);
    text-align: start;
  }

  th,
  td {
    block-size: var(--ui-row-height);
    padding-block: 0;
    padding-inline: var(--ui-space-3);
    border-block-end: var(--ui-border-width) solid var(--ui-color-border-subtle);
    text-align: start;
    vertical-align: middle;
  }

  tbody th {
    font-weight: var(--ui-font-weight-regular);
  }

  tbody tr:last-child > * {
    border-block-end: 0;
  }

  thead th {
    position: sticky;
    inset-block-start: 0;
    background: var(--ui-table-header-bg, var(--ui-color-surface-sunken));
    color: var(--ui-color-text-muted);
    font: var(--ui-font-label-sm);
    white-space: nowrap;
  }

  [data-align='center'] {
    text-align: center;
  }

  [data-align='end'] {
    text-align: end;
  }

  tbody tr:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  /* After the hover rule and as specific, so a hovered selected row keeps its colours. The text
     colour is paired with the background: in the high-contrast theme the selection background is
     dark. */
  tbody tr[data-selected] {
    background: var(--ui-table-row-selected-bg, var(--ui-color-selection-bg));
    color: var(--ui-table-row-selected-color, var(--ui-color-selection-fg));
  }

  .select {
    inline-size: 1px;
    padding-inline-end: 0;
  }

  input {
    inline-size: max(16px, var(--ui-icon-size-sm));
    block-size: max(16px, var(--ui-icon-size-sm));
    margin: 0;
    accent-color: var(--ui-color-action-primary-bg);
  }

  .sort {
    display: inline-flex;
    align-items: center;
    gap: var(--ui-space-1);
    min-block-size: 24px;
    margin-inline: calc(-1 * var(--ui-space-1));
    padding-inline: var(--ui-space-1);
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  .sort:hover {
    color: var(--ui-color-text-default);
  }

  input:focus-visible,
  .sort:focus-visible {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: var(--ui-focus-ring-offset);
  }

  [aria-sort] .sort {
    color: var(--ui-color-text-default);
  }

  .hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    [part='body'],
    th,
    td {
      border-color: CanvasText;
    }

    tbody tr[data-selected] {
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }

    input:focus-visible,
    .sort:focus-visible {
      outline-color: Highlight;
    }
  }
`;
