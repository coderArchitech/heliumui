import { css } from 'lit';

// The month grid of CalendarView, shared by ui-calendar and the date pickers. Day cells are at
// least 24px (WCAG 2.5.8) and square; the selected day is filled with the primary action
// colours, days inside a range with the selection colours (each background paired with its
// foreground). Logical properties only, so the grid mirrors in RTL.
export default css`
  :host {
    --_cell: max(24px, var(--ui-calendar-day-size, var(--ui-control-height-sm)));
  }

  .months {
    display: flex;
    flex-wrap: wrap;
    gap: var(--ui-space-4);
  }

  [part='header'] {
    display: flex;
    align-items: center;
    gap: var(--ui-space-1);
    margin-block-end: var(--ui-space-2);
  }

  .title {
    flex: 1;
    font: var(--ui-font-label-md);
    text-align: center;
  }

  .nav {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: var(--_cell);
    block-size: var(--_cell);
    padding: 0;
    border: 0;
    border-radius: var(--ui-radius-control);
    background: none;
    color: inherit;
    font-size: var(--ui-icon-size-md);
    cursor: pointer;
  }

  .nav:hover:not(:disabled) {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  .nav:disabled {
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  :host(:dir(rtl)) .nav svg {
    transform: scaleX(-1);
  }

  [part='body'] {
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }

  th {
    block-size: var(--_cell);
    padding: 0;
    color: var(--ui-color-text-muted);
    font: var(--ui-font-body-sm);
  }

  td {
    box-sizing: border-box;
    inline-size: var(--_cell);
    block-size: var(--_cell);
    padding: 0;
    border-radius: var(--ui-calendar-day-radius, var(--ui-radius-control));
    text-align: center;
  }

  td[data-date] {
    cursor: pointer;
  }

  td[data-date]:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  td[aria-current='date'] {
    box-shadow: inset 0 0 0 var(--ui-border-width) var(--ui-color-border-strong);
    font-weight: var(--ui-font-weight-semibold);
  }

  td[aria-selected='true'],
  td[data-preview] {
    border-radius: 0;
    background: var(--ui-calendar-range-bg, var(--ui-color-selection-bg));
    color: var(--ui-color-selection-fg);
  }

  td[aria-selected='true']:not([data-range]),
  td[data-start],
  td[data-end] {
    border-radius: var(--ui-calendar-day-radius, var(--ui-radius-control));
    background: var(--ui-calendar-selected-bg, var(--ui-color-action-primary-bg));
    color: var(--ui-color-action-primary-fg);
  }

  td[aria-disabled='true'] {
    background: none;
    color: var(--ui-color-text-disabled);
    text-decoration: line-through;
    cursor: not-allowed;
  }

  td:focus-visible {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: calc(-1 * var(--ui-focus-ring-width));
  }

  table[aria-disabled='true'] td {
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  @media (forced-colors: active) {
    td[aria-selected='true'],
    td[data-preview] {
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }

    td[aria-current='date'] {
      box-shadow: none;
      outline: 1px solid CanvasText;
      outline-offset: -1px;
    }

    td[aria-disabled='true'],
    .nav:disabled {
      color: GrayText;
    }

    td:focus-visible {
      outline-color: Highlight;
      outline-width: 3px;
    }
  }
`;
