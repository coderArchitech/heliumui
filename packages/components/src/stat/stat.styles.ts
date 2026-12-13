import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).

export default css`
  :host {
    display: block;
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
  }

  [part='label'] {
    color: var(--ui-color-text-muted);
    font: var(--ui-font-label-md);
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: var(--ui-space-gap-sm);
    margin-block-start: var(--ui-space-1);
  }

  [part='body'] {
    font: var(--ui-stat-value-font, var(--ui-font-heading-lg));
    font-variant-numeric: tabular-nums;
  }

  .change {
    color: var(--ui-color-text-muted);
    font: var(--ui-font-label-md);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .change > span {
    display: inline-flex;
    align-items: center;
    gap: var(--ui-space-1);
  }

  [data-sentiment='positive'] {
    color: var(--ui-stat-positive-color, var(--ui-color-text-success));
  }

  [data-sentiment='negative'] {
    color: var(--ui-stat-negative-color, var(--ui-color-text-danger));
  }

  [part='hint'] {
    margin-block-start: var(--ui-space-1);
    color: var(--ui-color-text-muted);
    font: var(--ui-font-body-sm);
  }

  [hidden] {
    display: none;
  }

  .vh {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    .change,
    [part='label'],
    [part='hint'] {
      color: CanvasText;
    }
  }
`;
