import { css } from 'lit';

// ui-date-range-picker's additions to the date field: the preset buttons beside the two
// months (above them when the panel is narrow), drawn as ghost buttons with the chosen preset
// in the selection colours (background paired with its foreground). The panel's placement,
// field and grid styles come from date-field.styles and calendar-view.styles.
export default css`
  .layout {
    display: flex;
    flex-wrap: wrap;
    gap: var(--ui-space-4);
    align-items: start;
  }

  [part='presets'] {
    display: flex;
    flex-direction: column;
    gap: var(--ui-space-1);
    min-inline-size: 8rem;
    padding-inline-end: var(--ui-space-3);
    border-inline-end: var(--ui-border-width) solid var(--ui-color-border-subtle);
  }

  [part='preset'] {
    min-block-size: max(24px, var(--ui-control-height-sm));
    padding-inline: var(--ui-space-inline-sm);
    border: 0;
    border-radius: var(--ui-radius-control);
    background: none;
    color: inherit;
    font: var(--ui-font-body-sm);
    text-align: start;
    cursor: pointer;
  }

  [part='preset']:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  [part='preset'][aria-pressed='true'] {
    background: var(--ui-calendar-range-bg, var(--ui-color-selection-bg));
    color: var(--ui-color-selection-fg);
  }

  [part='preset']:focus-visible {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: calc(-1 * var(--ui-focus-ring-width));
  }

  @media (forced-colors: active) {
    [part='presets'] {
      border-color: CanvasText;
    }

    [part='preset'][aria-pressed='true'] {
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }
  }
`;
