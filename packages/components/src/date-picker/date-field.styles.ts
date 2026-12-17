import { css } from 'lit';

// The date fields (ui-date-picker, ui-date-range-picker): drawn like ui-input's field, with a
// calendar button at the inline end. The calendar is a popover in the top layer placed below
// the field with anchor() insets (not position-area, which Firefox places at the viewport's
// left edge under RTL), mirrored for RTL, flipped above when there is no room (TDD §11).
export default css`
  :host {
    display: block;
    --_h: var(--ui-control-height-md);
    --_pad: var(--ui-space-inline-md);
    --_font: var(--ui-font-body-md);
    --_border: var(--ui-date-picker-border-color, var(--ui-color-border-default));
    color: var(--ui-color-text-default);
  }

  :host([size='sm']) {
    --_h: var(--ui-control-height-sm);
    --_pad: var(--ui-space-inline-sm);
    --_font: var(--ui-font-body-sm);
  }

  :host([size='lg']) {
    --_h: var(--ui-control-height-lg);
    --_pad: var(--ui-space-inline-lg);
  }

  [part='label'] {
    display: block;
    margin-block-end: var(--ui-space-1);
    font: var(--ui-font-label-md);
  }

  .required {
    margin-inline-start: var(--ui-space-1);
    color: var(--ui-color-text-danger);
  }

  [part='field'] {
    anchor-name: --ui-anchor;
    display: flex;
    align-items: center;
    gap: var(--ui-space-2);
    min-block-size: var(--ui-date-picker-height, var(--_h));
    padding-inline: var(--_pad) var(--ui-space-1);
    border: var(--ui-border-width) solid var(--_border);
    border-radius: var(--ui-date-picker-radius, var(--ui-radius-control));
    background: var(--ui-date-picker-bg, var(--ui-color-control-bg));
  }

  [part='field']:hover {
    --_border: var(--ui-color-border-strong);
  }

  [part='field']:has([part='control']:focus-visible) {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: var(--ui-focus-ring-offset);
  }

  [part='control'] {
    flex: 1;
    min-inline-size: 0;
    /* A percentage width lets the field shrink below the input's intrinsic size, so it
       reflows at 320 CSS px (WCAG 1.4.10); flex still sets the used width. */
    inline-size: 100%;
    align-self: stretch;
    padding: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: inherit;
    font: var(--_font);
    font-variant-numeric: tabular-nums;
  }

  [part='control']::placeholder {
    color: var(--ui-color-text-muted);
    opacity: 1;
  }

  .toggle {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    min-inline-size: 24px;
    min-block-size: 24px;
    padding: var(--ui-space-1);
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: transparent;
    color: var(--ui-color-text-muted);
    font-size: var(--ui-icon-size-md);
    cursor: pointer;
  }

  .toggle:hover:not(:disabled) {
    background: var(--ui-color-action-ghost-bg-hover);
    color: var(--ui-color-text-default);
  }

  .toggle:focus-visible {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: 0;
  }

  .toggle:disabled {
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  [part='panel'] {
    position-anchor: --ui-anchor;
    inset: anchor(bottom) auto auto anchor(left);
    position-try-fallbacks: flip-block;
    box-sizing: border-box;
    margin: 0;
    margin-block: var(--ui-space-1);
    padding: var(--ui-space-3);
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-radius-surface);
    background: var(--ui-color-surface-overlay);
    box-shadow: var(--ui-elevation-overlay);
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
  }

  :host(:dir(rtl)) [part='panel'] {
    inset: anchor(bottom) anchor(right) auto auto;
  }

  [part='hint'],
  [part='error'] {
    margin-block-start: var(--ui-space-1);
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

  :host(:state(user-invalid)) {
    --_border: var(--ui-color-border-danger);
  }

  :host([disabled]) [part='field'],
  :host(:disabled) [part='field'] {
    background: var(--ui-color-control-bg-disabled);
    color: var(--ui-color-text-disabled);
  }

  :host([readonly]) [part='field'] {
    background: var(--ui-color-surface-sunken);
  }

  @media (forced-colors: active) {
    [part='field'] {
      border-color: FieldText;
    }

    [part='field']:has([part='control']:focus-visible) {
      outline-color: Highlight;
    }

    [part='panel'] {
      border-color: CanvasText;
    }

    :host(:state(user-invalid)) [part='field'] {
      border-style: double;
      border-width: 3px;
    }

    :host([disabled]) [part='field'],
    :host(:disabled) [part='field'],
    .toggle:disabled {
      border-color: GrayText;
      color: GrayText;
    }
  }
`;
