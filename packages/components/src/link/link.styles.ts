import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).

export default css`
  :host {
    display: inline;
    --_c: var(--ui-link-color, var(--ui-color-text-link));
  }

  a {
    color: var(--_c);
    text-decoration-line: underline;
    text-decoration-thickness: from-font;
    text-underline-offset: 0.15em;
    border-radius: var(--ui-radius-sm);
    cursor: pointer;
  }

  a:hover {
    --_c: var(--ui-link-color-hover, var(--ui-color-text-link-hover));
    text-decoration-thickness: 0.125em;
  }

  ${focusRing('a')}

  a:not([href]) {
    cursor: auto;
  }

  :host([variant='standalone']) a {
    font: var(--ui-font-label-md);
    text-decoration-line: none;
  }

  :host([variant='standalone']) a:hover {
    text-decoration-line: underline;
  }

  [part='icon'] {
    display: inline-flex;
    margin-inline-start: 0.25em;
    vertical-align: -0.125em;
  }

  .vh {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    a {
      color: LinkText;
    }
  }
`;
