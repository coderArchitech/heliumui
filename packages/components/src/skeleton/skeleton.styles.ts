import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).

export default css`
  :host {
    --_c: var(--ui-skeleton-color, var(--ui-color-border-subtle));
    display: block;
    animation: ui-skeleton-pulse calc(5 * var(--ui-motion-duration-slow))
      var(--ui-motion-ease-standard) infinite;
  }

  div {
    display: flex;
    flex-direction: column;
  }

  span {
    block-size: 0.8em;
    margin-block: calc((1lh - 0.8em) / 2);
    border-radius: var(--ui-skeleton-radius, var(--ui-radius-sm));
    background: var(--_c);
  }

  span:last-child:not(:first-child) {
    inline-size: 60%;
  }

  :host([variant='block']),
  :host([variant='circle']) {
    border-radius: var(--ui-skeleton-radius, var(--ui-radius-md));
    background: var(--_c);
  }

  :host([variant='block']) {
    block-size: var(--ui-space-16);
  }

  :host([variant='circle']) {
    display: inline-block;
    vertical-align: middle;
    inline-size: var(--ui-skeleton-size, var(--ui-space-8));
    block-size: var(--ui-skeleton-size, var(--ui-space-8));
    border-radius: var(--ui-radius-full);
  }

  @keyframes ui-skeleton-pulse {
    50% {
      opacity: 0.5;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :host {
      animation: none;
    }
  }

  @media (forced-colors: active) {
    :host {
      --_c: GrayText;
      forced-color-adjust: none;
    }
  }
`;
