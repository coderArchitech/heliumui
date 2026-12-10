import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// The public hooks of ui-multi-select, mapped onto the shared combobox styles' private
// variables, and the chips in the field (drawn like ui-tag; the remove button is 24 × 24 px,
// WCAG 2.5.8).
export default css`
  :host {
    --_radius: var(--ui-multi-select-radius, var(--ui-radius-control));
    --_height: var(--ui-multi-select-height);
    --_bg: var(--ui-multi-select-bg, var(--ui-color-control-bg));
    --_border-color: var(--ui-multi-select-border-color, var(--ui-color-border-default));
    --_panel-max: var(--ui-multi-select-panel-max-height, 20rem);
  }

  [part='field'] {
    padding-inline-start: var(--ui-space-1);
  }

  [part='control'] {
    padding-inline-start: calc(var(--_pad) - var(--ui-space-1));
  }

  .chip {
    display: inline-flex;
    align-items: center;
    max-inline-size: 100%;
    min-block-size: 24px;
    box-sizing: border-box;
    border: var(--ui-border-width) solid var(--ui-color-border-default);
    border-radius: var(--ui-radius-full);
    background: var(--ui-multi-select-chip-bg, var(--ui-color-surface-sunken));
    color: var(--ui-color-text-default);
    font: var(--ui-font-label-md);
    cursor: default;
  }

  :host([size='sm']) .chip {
    font: var(--ui-font-label-sm);
  }

  .chip-text {
    min-inline-size: 0;
    padding-inline: 0.625em;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .chip button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    inline-size: 24px;
    block-size: 24px;
    margin: 0;
    margin-inline: -0.375em 0.125em;
    padding: 0;
    border: 0;
    border-radius: var(--ui-radius-full);
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  .chip button:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  ${focusRing('.chip button')}

  :host([disabled]) .chip,
  :host(:disabled) .chip {
    border-color: var(--ui-color-border-subtle);
    color: var(--ui-color-text-disabled);
  }

  @media (forced-colors: active) {
    .chip {
      border-color: CanvasText;
    }

    :host([disabled]) .chip,
    :host(:disabled) .chip {
      border-color: GrayText;
      color: GrayText;
    }
  }
`;
