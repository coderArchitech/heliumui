import { css } from 'lit';

// Lines above, between and below the items; each ui-details draws its own summary and body.
export default css`
  :host {
    display: block;
    border-block: var(--ui-border-width) solid
      var(--ui-accordion-border-color, var(--ui-color-border-subtle));
  }

  ::slotted(:not(:first-child)) {
    border-block-start: var(--ui-border-width) solid
      var(--ui-accordion-border-color, var(--ui-color-border-subtle));
  }

  @media (forced-colors: active) {
    :host,
    ::slotted(:not(:first-child)) {
      border-color: CanvasText;
    }
  }
`;
