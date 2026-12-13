import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).

export default css`
  :host {
    --_g: var(--ui-description-list-gap, var(--ui-space-gap-md));
    display: block;
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
  }

  dl {
    display: grid;
    grid-template-columns: var(--ui-description-list-term-width, fit-content(40%)) minmax(0, 1fr);
    column-gap: var(--ui-space-gap-lg);
    row-gap: var(--_g);
    align-items: baseline;
    margin: 0;
  }

  ::slotted(dt) {
    grid-column: 1;
    color: var(--ui-description-list-term-color, var(--ui-color-text-muted));
    font: var(--ui-font-label-md);
    line-height: inherit;
  }

  ::slotted(dd) {
    grid-column: 2;
    margin: 0;
    overflow-wrap: anywhere;
  }

  :host([orientation='vertical']) dl {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 0;
  }

  :host([orientation='vertical']) ::slotted(*) {
    grid-column: 1;
  }

  :host([orientation='vertical']) ::slotted(dt:not(:first-child)) {
    margin-block-start: var(--_g);
  }

  :host([orientation='vertical']) ::slotted(dd) {
    margin-block-start: var(--ui-space-1);
  }

  @media (forced-colors: active) {
    ::slotted(dt) {
      color: CanvasText;
    }
  }
`;
