import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).
// The buttons are the app's elements, so the group styles them only through inherited custom
// properties: `--ui-button-radius` / `--ui-icon-button-radius` take a four-corner value per
// position (physical corner order, mirrored with :dir(rtl), as the overlay insets are).
// Neighbouring borders overlap by one border width (filled variants keep a hairline gap instead); the hovered or focused button is raised
// so its border and focus ring are not covered by the next button.
export default css`
  :host {
    display: inline-flex;
    vertical-align: middle;
    --_bgr: var(--ui-button-group-radius, var(--ui-radius-control));
  }

  [part='body'] {
    display: flex;
    align-items: stretch;
  }

  :host([orientation='vertical']) [part='body'] {
    flex-direction: column;
  }

  ::slotted(*) {
    --_bgc: 0;
    --ui-button-radius: var(--_bgc);
    --ui-icon-button-radius: var(--_bgc);
  }

  ::slotted(:not(:first-child)) {
    margin-inline-start: calc(-1 * var(--ui-border-width));
  }

  ::slotted([variant='primary']:not(:first-child)),
  ::slotted([variant='danger']:not(:first-child)) {
    margin-inline-start: var(--ui-border-width);
  }

  ::slotted(:hover),
  ::slotted(:focus-within) {
    position: relative;
    z-index: 1;
  }

  ::slotted(:first-child:not(:last-child)) {
    --_bgc: var(--_bgr) 0 0 var(--_bgr);
  }

  ::slotted(:last-child:not(:first-child)) {
    --_bgc: 0 var(--_bgr) var(--_bgr) 0;
  }

  :host(:dir(rtl)) ::slotted(:first-child:not(:last-child)) {
    --_bgc: 0 var(--_bgr) var(--_bgr) 0;
  }

  :host(:dir(rtl)) ::slotted(:last-child:not(:first-child)) {
    --_bgc: var(--_bgr) 0 0 var(--_bgr);
  }

  :host([orientation='vertical']) ::slotted(:not(:first-child)) {
    margin-inline-start: 0;
    margin-block-start: calc(-1 * var(--ui-border-width));
  }

  :host([orientation='vertical']) ::slotted([variant='primary']:not(:first-child)),
  :host([orientation='vertical']) ::slotted([variant='danger']:not(:first-child)) {
    margin-block-start: var(--ui-border-width);
  }

  :host([orientation='vertical']) ::slotted(:first-child:not(:last-child)) {
    --_bgc: var(--_bgr) var(--_bgr) 0 0;
  }

  :host([orientation='vertical']) ::slotted(:last-child:not(:first-child)) {
    --_bgc: 0 0 var(--_bgr) var(--_bgr);
  }

  ::slotted(:only-child) {
    --_bgc: var(--_bgr);
  }
`;
