import { css } from 'lit';

// The host has a fixed block size; the body is the scroll container (`role="grid"`) with
// `contain: strict` (TDD §19). Inside it the header row group is sticky at the block start,
// and the row group is as tall as every row together (capped and scaled by the virtualiser).
// Each rendered row is placed with its own transform, including the focused row when it is
// outside the window.
//
// Every row is a CSS grid with the same column tracks. The tracks and the sticky offsets of
// pinned columns (`[data-ps]`, `[data-pe]`) come from a constructed style sheet the component
// writes when the columns change; sizes and offsets are set through the CSSOM on the elements
// that use them. Both work under a strict CSP. Pinned cells are sticky and opaque.
export default css`
  :host {
    display: flex;
    flex-direction: column;
    block-size: var(--ui-data-grid-height, 24rem);
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
  }

  [part='label'] {
    margin-block-end: var(--ui-space-2);
    font: var(--ui-font-label-md);
  }

  [part='label'][hidden] {
    display: none;
  }

  [part='body'] {
    position: relative;
    flex: 1;
    min-block-size: 0;
    overflow: auto;
    contain: strict;
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-radius-surface);
    font-variant-numeric: tabular-nums;
    /* The scroll padding (set by the component) keeps focused cells clear of the sticky
       header and pinned columns. */
  }

  .head,
  .rows {
    min-inline-size: 100%;
  }

  .head {
    position: sticky;
    inset-block-start: 0;
    z-index: 2;
    color: var(--ui-color-text-muted);
    font: var(--ui-font-label-sm);
  }

  .rows {
    position: relative;
  }

  .rows > .r {
    position: absolute;
    inset-block-start: 0;
    inset-inline-start: 0;
    min-inline-size: 100%;
  }

  .r {
    display: grid;
    box-sizing: border-box;
    block-size: var(--ui-row-height, 36px);
    --_bg: var(--ui-color-surface-default);
  }

  .head .r {
    --_bg: var(--ui-data-grid-header-bg, var(--ui-color-surface-sunken));
  }

  /* Every cell is sized by its track and the row, so it is fully contained: new text in a
     recycled cell lays out only that cell. */
  .r > * {
    contain: strict;
    box-sizing: border-box;
    min-inline-size: 0;
    padding-inline: var(--ui-space-3);
    overflow: hidden;
    border-block-end: var(--ui-border-width) solid var(--ui-color-border-subtle);
    background: var(--_bg);
    white-space: nowrap;
    text-overflow: ellipsis;
    align-content: center;
    outline: none;
  }

  .r > .gap {
    padding: 0;
  }

  [data-ps],
  [data-pe] {
    position: sticky;
    z-index: 1;
  }

  [data-align='center'] {
    text-align: center;
  }

  [data-align='end'] {
    text-align: end;
  }

  .rows .r:hover > * {
    background-image: linear-gradient(
      var(--ui-color-action-ghost-bg-hover),
      var(--ui-color-action-ghost-bg-hover)
    );
  }

  /* After the hover rule, so a hovered selected row keeps its colours. Background and text
     colour are paired: in the high-contrast theme the selection background is dark. */
  .r[data-selected] {
    --_bg: var(--ui-data-grid-row-selected-bg, var(--ui-color-selection-bg));
    color: var(--ui-data-grid-row-selected-color, var(--ui-color-selection-fg));
  }

  .r[data-selected] > * {
    background-image: none;
  }

  /* Server mode: a row whose data is still loading shows a placeholder bar per cell. */
  .r[data-loading] > [role='gridcell']:not(.sel)::after {
    content: '';
    display: block;
    inline-size: 60%;
    block-size: 0.75em;
    border-radius: var(--ui-radius-sm);
    background: var(--ui-color-surface-sunken);
  }

  .sel {
    display: flex;
    align-items: center;
    justify-content: center;
    padding-inline: 0;
  }

  .sel input {
    inline-size: max(16px, var(--ui-icon-size-sm));
    block-size: max(16px, var(--ui-icon-size-sm));
    margin: 0;
    accent-color: var(--ui-color-action-primary-bg);
  }

  .filter {
    display: flex;
    align-items: center;
    gap: var(--ui-space-1);
    padding-inline: var(--ui-space-1);
  }

  /* A cell being edited holds a native input (the editing feature). */
  [data-edit] {
    display: flex;
    align-items: center;
    padding-inline: var(--ui-space-1);
  }

  .f,
  .e {
    flex: 1 1 0;
    min-inline-size: 0;
    block-size: max(24px, calc(100% - 2 * var(--ui-space-1)));
    box-sizing: border-box;
    margin: 0;
    padding-inline: var(--ui-space-1);
    border: var(--ui-border-width) solid var(--ui-color-border-default);
    border-radius: var(--ui-radius-sm);
    background: var(--ui-color-control-bg);
    color: var(--ui-color-text-default);
    font: inherit;
  }

  .f::placeholder {
    color: var(--ui-color-text-muted);
  }

  .sort {
    display: flex;
    align-items: center;
    gap: var(--ui-space-1);
    inline-size: calc(100% + 2 * var(--ui-space-1));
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

  [data-align='end'] .sort {
    flex-direction: row-reverse;
  }

  [data-align='center'] .sort {
    justify-content: center;
  }

  .sort .text {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sort svg {
    flex: none;
  }

  .sort:hover,
  [aria-sort] .sort {
    color: var(--ui-color-text-default);
  }

  .order {
    font-size: 0.75em;
  }

  /* Headers with a column menu button lay out in a row. */
  .hm {
    display: flex;
    align-items: center;
    gap: var(--ui-space-1);
  }

  .hm > .sort {
    flex: 1;
    min-inline-size: 0;
    inline-size: auto;
  }

  .hm > .text {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .cm {
    flex: none;
    display: grid;
    place-items: center;
    inline-size: 24px;
    block-size: 24px;
    padding: 0;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: none;
    color: inherit;
    cursor: pointer;
  }

  .cm:hover,
  .cm[aria-expanded='true'] {
    background: var(--ui-color-action-ghost-bg-hover);
    color: var(--ui-color-text-default);
  }

  .cm[aria-expanded='true'] {
    anchor-name: --ui-data-grid-menu;
  }

  /* Header drag (reorderable): the dragged header, and the edge the column goes to. */
  [data-drag] {
    cursor: grabbing;
  }

  [data-drop='s'] {
    border-inline-start: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
  }

  [data-drop='e'] {
    border-inline-end: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
  }

  /* The column menu: a popover in the top layer below its button, aligned with the button's
     inline end. Two physical insets per direction (not position-area, see ui-menu). */
  .menu {
    position-anchor: --ui-data-grid-menu;
    inset: anchor(bottom) anchor(right) auto auto;
    position-try-fallbacks: flip-block, flip-inline;
    box-sizing: border-box;
    min-inline-size: 10rem;
    margin: 0;
    margin-block: var(--ui-space-1);
    padding: var(--ui-space-1);
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-radius-surface);
    background: var(--ui-color-surface-overlay);
    box-shadow: var(--ui-elevation-overlay);
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
  }

  :host(:dir(rtl)) .menu {
    inset: anchor(bottom) auto auto anchor(left);
  }

  .menu [role='menuitem'] {
    display: block;
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: 32px;
    padding-inline: var(--ui-space-3);
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  .menu [role='menuitem']:hover,
  .menu [role='menuitem']:focus-visible {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  /* Resize handle at the inline end of a header (resizable grids). Header cells are
     contained, so they are its containing block. */
  .rz {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    box-sizing: border-box;
    inline-size: 8px;
    cursor: col-resize;
    touch-action: none;
  }

  .rz:hover,
  .rz:active {
    border-inline-end: var(--ui-focus-ring-width) solid var(--ui-color-border-strong);
  }

  .hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  [role='gridcell']:focus-visible,
  [role='columnheader']:focus-visible,
  .r button:focus-visible,
  .r input:focus-visible,
  .r select:focus-visible,
  .menu [role='menuitem']:focus-visible {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: calc(-1 * var(--ui-focus-ring-width));
  }

  .probe {
    position: absolute;
    visibility: hidden;
    block-size: var(--ui-row-height, 36px);
    inline-size: 0;
  }

  @media (forced-colors: active) {
    [part='body'],
    .r > * {
      border-color: CanvasText;
    }

    .r[data-loading] > [role='gridcell']::after {
      background: GrayText;
    }

    .r[data-selected] > * {
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }

    [role='gridcell']:focus-visible,
    [role='columnheader']:focus-visible,
    .r button:focus-visible,
    .r input:focus-visible,
    .r select:focus-visible {
      outline-color: Highlight;
    }

    .rz:hover,
    .rz:active,
    [data-drop] {
      border-color: Highlight;
    }

    .menu {
      border-color: CanvasText;
    }

    .menu [role='menuitem']:focus-visible {
      outline-color: Highlight;
    }

    .f,
    .e {
      border-color: FieldText;
      background: Field;
      color: FieldText;
    }
  }
`;
