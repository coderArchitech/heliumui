import { css } from 'lit';

// The host is the focusable item (roving tabindex from the menu), so focus and hover are drawn
// on the host. Rows are at least 24px high (WCAG 2.5.8). The host is also the anchor of its
// submenu (anchor names are scoped to this shadow root, TDD §11): the submenu opens at the
// item's inline end, aligned with its top, and flips to the other side when there is no room.
// Areas are physical and mirrored with `:host(:dir(rtl))` (logical and `self-*` areas resolve
// against the top layer's LTR containing block in some engines; see ui-popover).
// `justify-self` is physical too (`left` in LTR, `right` in RTL), keeping the panel against
// the item: Firefox resolves `self-start` against the top layer's LTR containing block.
// `align-self: self-start` keeps it from stretching down the area now that the insets are 0.
export default css`
  :host {
    anchor-name: --ui-anchor;
    display: flex;
    align-items: center;
    gap: var(--ui-space-2);
    min-block-size: max(24px, var(--ui-control-height-sm));
    padding-inline: var(--ui-space-2);
    border-radius: var(--ui-radius-sm);
    color: var(--ui-color-text-default);
    cursor: pointer;
    outline: none;
  }

  :host(:focus),
  :host(:state(open)) {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  :host(:focus-visible) {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: calc(-1 * var(--ui-focus-ring-width));
  }

  [part='icon'],
  ::slotted([slot='prefix']) {
    display: inline-flex;
    flex: none;
    inline-size: 1em;
    font-size: var(--ui-icon-size-sm);
  }

  [part='label'] {
    flex: 1;
    min-inline-size: 0;
  }

  ::slotted([slot='suffix']) {
    color: var(--ui-color-text-muted);
    font: var(--ui-font-body-sm);
  }

  .chevron {
    flex: none;
    color: var(--ui-color-text-muted);
    font-size: var(--ui-icon-size-sm);
  }

  :host(:dir(rtl)) .chevron {
    transform: scaleX(-1);
  }

  [part='panel'] {
    position-anchor: --ui-anchor;
    position-area: right span-bottom;
    justify-self: left;
    align-self: self-start;
    position-try-fallbacks: flip-inline, flip-block;
    /* 0, not auto: Firefox keeps auto insets at the static position instead of the area. */
    inset: 0;
    box-sizing: border-box;
    min-inline-size: 10rem;
    max-block-size: var(--ui-menu-panel-max-height, 20rem);
    margin: 0;
    margin-block: calc(-1 * var(--ui-space-1));
    padding: var(--ui-space-1);
    overflow-y: auto;
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-radius-surface);
    background: var(--ui-color-surface-overlay);
    box-shadow: var(--ui-elevation-overlay);
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
    cursor: default;
  }

  :host(:dir(rtl)) [part='panel'] {
    position-area: left span-bottom;
    justify-self: right;
    align-self: self-start;
  }

  :host([disabled]) {
    background: none;
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  @media (forced-colors: active) {
    :host(:focus),
    :host(:state(open)) {
      background: Highlight;
      color: HighlightText;
    }

    :host(:focus-visible) {
      outline-color: CanvasText;
    }

    :host([disabled]) {
      background: none;
      color: GrayText;
    }

    [part='panel'] {
      border-color: CanvasText;
    }
  }
`;
