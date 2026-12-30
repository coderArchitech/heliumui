import { css } from 'lit';

// The editable comboboxes (ui-combobox, ui-multi-select): a field drawn like ui-input's, and a
// list in a popover in the top layer placed below the field with anchor() insets (not
// position-area, which Firefox places at the viewport's left edge under RTL), mirrored for
// RTL, flipped above when there is no room (TDD §11). Each component maps its public
// `--ui-<name>-*` hooks onto the private `--_radius`, `--_bg`, `--_height`, `--_border-color`
// and `--_panel-max` in its own styles. Rows have a fixed block size, so long lists can be
// virtualised; long labels are cut with an ellipsis.
export default css`
  :host {
    display: block;
    --_h: var(--ui-control-height-md);
    --_pad: var(--ui-space-inline-md);
    --_font: var(--ui-font-body-md);
    --_border: var(--_border-color);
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
    flex-wrap: wrap;
    align-items: center;
    gap: var(--ui-space-1) var(--ui-space-2);
    min-block-size: var(--_height, var(--_h));
    box-sizing: border-box;
    padding-block: var(--ui-space-1);
    padding-inline: var(--_pad) var(--ui-space-1);
    border: var(--ui-border-width) solid var(--_border);
    border-radius: var(--_radius);
    background: var(--_bg);
    cursor: text;
  }

  [part='field']:hover {
    --_border: var(--ui-color-border-strong);
  }

  [part='field']:has([part='control']:focus-visible) {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: var(--ui-focus-ring-offset);
  }

  [part='control'] {
    flex: 1 1 4rem;
    min-inline-size: 0;
    align-self: stretch;
    padding: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: inherit;
    font: var(--_font);
  }

  [part='control']::placeholder {
    color: var(--ui-color-text-muted);
    opacity: 1;
  }

  .toggle {
    flex: none;
    box-sizing: border-box;
    inline-size: 24px;
    block-size: 24px;
    padding: var(--ui-space-1);
    color: var(--ui-color-text-muted);
    cursor: pointer;
    transition: transform var(--ui-motion-duration-fast) var(--ui-motion-ease-standard);
  }

  :host(:state(open)) .toggle {
    transform: rotate(180deg);
  }

  [part='panel'] {
    position-anchor: --ui-anchor;
    inset: anchor(bottom) auto auto anchor(left);
    position-try-fallbacks: flip-block;
    box-sizing: border-box;
    min-inline-size: anchor-size(inline);
    max-inline-size: min(max(anchor-size(inline), 24rem), calc(100vw - 2 * var(--ui-space-2)));
    max-block-size: var(--_panel-max);
    margin: 0;
    margin-block: var(--ui-space-1);
    padding: var(--ui-space-1);
    overflow-y: auto;
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-radius-surface);
    background: var(--ui-color-surface-overlay);
    box-shadow: var(--ui-elevation-overlay);
    color: var(--ui-color-text-default);
    font: var(--_font);
  }

  :host(:dir(rtl)) [part='panel'] {
    inset: anchor(bottom) anchor(right) auto auto;
  }

  [role='listbox'] {
    block-size: var(--_total, auto);
  }

  .window {
    transform: translateY(var(--_offset, 0));
  }

  .option {
    display: flex;
    align-items: center;
    gap: var(--ui-space-2);
    box-sizing: border-box;
    block-size: max(24px, var(--ui-control-height-sm));
    padding-inline: var(--ui-space-2);
    border-radius: var(--ui-radius-sm);
    cursor: pointer;
    white-space: nowrap;
  }

  .option:hover,
  .option[data-active] {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  .option[data-active] {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: calc(-1 * var(--ui-focus-ring-width));
  }

  .option[aria-disabled='true'] {
    background: none;
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  .check {
    display: inline-flex;
    flex: none;
    inline-size: 1em;
    font-size: var(--ui-icon-size-sm);
  }

  .text {
    flex: 1;
    min-inline-size: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  mark {
    background: none;
    color: inherit;
    font-weight: var(--ui-font-weight-semibold);
    text-decoration: underline;
  }

  .status {
    padding: var(--ui-space-1) var(--ui-space-2);
    color: var(--ui-color-text-muted);
  }

  .status:empty {
    display: none;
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
    cursor: not-allowed;
  }

  :host([readonly]) [part='field'] {
    background: var(--ui-color-surface-sunken);
    cursor: default;
  }

  @media (prefers-reduced-motion: reduce) {
    .toggle {
      transition: none;
    }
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

    .option:hover,
    .option[data-active] {
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }

    .option[data-active] {
      outline-color: CanvasText;
    }

    .option[aria-disabled='true'] {
      background: none;
      color: GrayText;
    }

    mark {
      color: inherit;
    }

    :host(:state(user-invalid)) [part='field'] {
      border-style: double;
      border-width: 3px;
    }

    :host([disabled]) [part='field'],
    :host(:disabled) [part='field'] {
      border-color: GrayText;
      color: GrayText;
    }
  }
`;
