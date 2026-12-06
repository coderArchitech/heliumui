import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).

export default css`
  :host {
    --_s: var(--ui-icon-size-md);
    display: inline-flex;
    vertical-align: middle;
    color: var(--ui-spinner-color, currentColor);
    font-size: var(--ui-spinner-size, var(--_s));
    line-height: 1;
  }

  :host([size='sm']) {
    --_s: var(--ui-icon-size-sm);
  }

  :host([size='lg']) {
    --_s: var(--ui-icon-size-lg);
  }

  [role='progressbar'] {
    display: inline-flex;
  }

  @media (forced-colors: active) {
    :host {
      color: CanvasText;
    }
  }
`;
