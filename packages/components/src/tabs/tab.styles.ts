import { css } from 'lit';

// The host is the focusable tab (roving tabindex from ui-tabs), so focus, hover and the
// selected indicator are drawn on the host. The indicator is an inset box shadow on the
// block-end edge (inline-end edge in a vertical strip), so it needs no extra element and
// takes no space. Forced colours drop box shadows, so there it is an ::after bar in
// Highlight instead. Targets are at least 24px high (WCAG 2.5.8).
export default css`
  :host {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    gap: var(--ui-space-2);
    min-block-size: max(24px, var(--ui-control-height-md));
    padding-inline: var(--ui-space-3);
    border-radius: var(--ui-radius-sm) var(--ui-radius-sm) 0 0;
    color: var(--ui-color-text-muted);
    font: var(--ui-font-label-md);
    white-space: nowrap;
    cursor: pointer;
    outline: none;
    user-select: none;
  }

  :host(:hover) {
    background: var(--ui-color-action-ghost-bg-hover);
    color: var(--ui-color-text-default);
  }

  :host(:state(selected)) {
    box-shadow: inset 0 -2px 0 var(--ui-tab-indicator-color, var(--ui-color-action-primary-bg));
    color: var(--ui-color-text-default);
  }

  :host([data-orientation='vertical']) {
    justify-content: flex-start;
    border-radius: var(--ui-radius-sm);
  }

  :host([data-orientation='vertical']:state(selected)) {
    box-shadow: inset -2px 0 0 var(--ui-tab-indicator-color, var(--ui-color-action-primary-bg));
  }

  :host([data-orientation='vertical']:dir(rtl):state(selected)) {
    box-shadow: inset 2px 0 0 var(--ui-tab-indicator-color, var(--ui-color-action-primary-bg));
  }

  :host(:focus-visible) {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: calc(-1 * var(--ui-focus-ring-width));
  }

  :host([disabled]) {
    color: var(--ui-color-text-disabled);
    background: none;
    cursor: not-allowed;
  }

  ::slotted([slot='prefix']) {
    display: inline-flex;
    font-size: var(--ui-icon-size-sm);
  }

  @media (forced-colors: active) {
    :host {
      position: relative;
    }

    :host(:state(selected)) {
      color: CanvasText;
    }

    :host(:state(selected))::after {
      position: absolute;
      inset: auto 0 0;
      block-size: 3px;
      background: Highlight;
      content: '';
    }

    :host([data-orientation='vertical']:state(selected))::after {
      inset-block: 0;
      inset-inline: auto 0;
      block-size: auto;
      inline-size: 3px;
    }

    :host(:focus-visible) {
      outline-color: Highlight;
    }

    :host([disabled]) {
      color: GrayText;
    }
  }
`;
