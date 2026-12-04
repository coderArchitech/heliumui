import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).

export default css`
  :host {
    display: inline-block;
    flex-shrink: 0;
    inline-size: var(--ui-icon-size, 1em);
    block-size: var(--ui-icon-size, 1em);
    vertical-align: -0.125em;
  }

  span,
  svg {
    display: block;
    inline-size: 100%;
    block-size: 100%;
  }

  :host(:dir(rtl)) svg[data-flip] {
    transform: scaleX(-1);
  }

  @media (forced-colors: active) {
    svg {
      forced-color-adjust: auto;
    }
  }
`;
