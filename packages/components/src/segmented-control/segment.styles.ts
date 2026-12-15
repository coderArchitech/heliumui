import { css } from 'lit';

// A segment is a pill inside the control's track. The checked one is raised (surface-raised
// with a strong border, so it stays distinct in high contrast). The host takes focus (roving
// tabindex from the control), so the ring is drawn on the host. At least 24px high (WCAG 2.5.8);
// the control sets `--_sh` (segment height) and `--_sf` (font) from its `size`.
export default css`
  :host {
    display: inline-flex;
    flex: 1 1 auto;
    align-items: center;
    justify-content: center;
    gap: var(--ui-space-1);
    box-sizing: border-box;
    min-block-size: max(24px, var(--_sh, var(--ui-control-height-md)));
    min-inline-size: 24px;
    padding-inline: var(--ui-space-inline-sm);
    border: var(--ui-border-width) solid transparent;
    border-radius: calc(var(--ui-radius-control) - var(--ui-space-1) / 2);
    color: var(--ui-color-text-default);
    font: var(--_sf, var(--ui-font-label-md));
    white-space: nowrap;
    cursor: pointer;
    outline: none;
    transition: background-color var(--ui-motion-duration-fast) var(--ui-motion-ease-standard);
  }

  :host(:hover) {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  :host(:state(checked)) {
    border-color: var(--ui-color-border-strong);
    background: var(--ui-color-surface-raised);
    box-shadow: var(--ui-elevation-raised);
  }

  :host(:focus-visible) {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: var(--ui-focus-ring-offset);
  }

  ::slotted([slot='icon']) {
    display: inline-flex;
    font-size: var(--ui-icon-size-md);
  }

  :host([disabled]) {
    color: var(--ui-color-text-disabled);
    background: transparent;
    cursor: not-allowed;
  }

  @media (forced-colors: active) {
    :host(:state(checked)) {
      border-color: Highlight;
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }

    :host(:focus-visible) {
      outline-color: CanvasText;
    }

    :host([disabled]) {
      color: GrayText;
    }
  }
`;
