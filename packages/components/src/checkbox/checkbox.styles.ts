import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// The native checkbox is the box (appearance: none), with the glyph stacked on top in the
// same grid cell. The whole label row is the target, at least 24px high (WCAG 2.5.8).
export default css`
  :host {
    display: block;
    --_size: var(--ui-checkbox-size, var(--ui-icon-size-md));
    --_font: var(--ui-font-body-md);
    color: var(--ui-color-text-default);
  }

  :host([size='sm']) {
    --_size: var(--ui-checkbox-size, var(--ui-icon-size-sm));
    --_font: var(--ui-font-body-sm);
  }

  :host([size='lg']) {
    --_size: var(--ui-checkbox-size, var(--ui-icon-size-lg));
  }

  label {
    display: inline-flex;
    align-items: center;
    gap: var(--ui-space-2);
    min-block-size: 24px;
    font: var(--_font);
    cursor: pointer;
  }

  .box {
    display: inline-grid;
    flex: none;
  }

  [part='control'],
  [part='icon'] {
    grid-area: 1 / 1;
    inline-size: var(--_size);
    block-size: var(--_size);
  }

  [part='control'] {
    appearance: none;
    margin: 0;
    border: var(--ui-border-width) solid var(--ui-color-border-strong);
    border-radius: var(--ui-checkbox-radius, var(--ui-radius-sm));
    background: var(--ui-color-control-bg);
    cursor: inherit;
  }

  ${focusRing('[part="control"]')}

  [part='icon'] {
    display: grid;
    place-items: center;
    color: var(--ui-color-action-primary-fg);
    font-size: calc(var(--_size) * 0.75);
    pointer-events: none;
    visibility: hidden;
  }

  :host(:state(checked)) [part='control'],
  :host([indeterminate]) [part='control'] {
    border-color: transparent;
    background: var(--ui-checkbox-checked-bg, var(--ui-color-action-primary-bg));
  }

  :host(:state(checked)) [part='icon'],
  :host([indeterminate]) [part='icon'] {
    visibility: visible;
  }

  :host(:state(user-invalid)) [part='control'] {
    border-color: var(--ui-color-border-danger);
  }

  [part='hint'],
  [part='error'] {
    margin-block-start: var(--ui-space-1);
    margin-inline-start: calc(var(--_size) + var(--ui-space-2));
    font: var(--ui-font-body-sm);
  }

  [part='hint'] {
    color: var(--ui-color-text-muted);
  }

  [part='error'] {
    color: var(--ui-color-text-danger);
  }

  [part='error']:empty {
    margin-block-start: 0;
  }

  :host([disabled]) label,
  :host(:disabled) label {
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  :host([disabled]) [part='control'],
  :host(:disabled) [part='control'] {
    opacity: var(--ui-opacity-disabled);
  }

  @media (forced-colors: active) {
    [part='control'] {
      border-color: CanvasText;
      background: Canvas;
    }

    :host(:state(checked)) [part='control'],
    :host([indeterminate]) [part='control'] {
      border-color: Highlight;
      background: Highlight;
    }

    [part='icon'] {
      color: HighlightText;
    }

    :host([disabled]) [part='control'],
    :host(:disabled) [part='control'] {
      border-color: GrayText;
    }

    :host([disabled]) label,
    :host(:disabled) label {
      color: GrayText;
    }
  }
`;
