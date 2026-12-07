import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).

export default css`
  :host {
    --_p: var(--ui-card-padding, var(--ui-space-inset-md));
    --_r: var(--ui-card-radius, var(--ui-radius-surface));
    --_sh: var(--ui-card-shadow, var(--ui-elevation-1));
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--_p);
    padding-block: var(--_p);
    border: var(--ui-border-width) solid var(--ui-card-border-color, var(--ui-color-border-subtle));
    border-radius: var(--_r);
    background: var(--ui-card-bg, var(--ui-color-surface-raised));
    box-shadow: var(--_sh);
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
  }

  :host([href]:hover) {
    --_sh: var(--ui-card-shadow, var(--ui-elevation-2));
  }

  .media {
    margin-block-start: calc(-1 * var(--_p));
    overflow: hidden;
    border-start-start-radius: var(--_r);
    border-start-end-radius: var(--_r);
  }

  .media ::slotted(*) {
    display: block;
    inline-size: 100%;
  }

  [part='header'],
  [part='body'],
  [part='footer'] {
    padding-inline: var(--_p);
  }

  [part='header'] {
    font: var(--ui-font-heading-sm);
  }

  [part='header'] ::slotted(*) {
    margin: 0;
    font: inherit;
  }

  [part='body'] {
    flex: 1;
  }

  [part='footer'] {
    position: relative;
  }

  [part='footer']:not([hidden]) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--ui-space-gap-sm);
  }

  a {
    color: inherit;
    text-decoration: none;
    outline: none;
  }

  a:hover {
    text-decoration: underline;
  }

  a::after {
    content: '';
    position: absolute;
    inset: calc(-1 * var(--ui-border-width));
    border-radius: var(--_r);
  }

  a:focus-visible::after {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: var(--ui-focus-ring-offset);
  }

  @media (forced-colors: active) {
    :host {
      border-color: CanvasText;
    }

    a {
      color: LinkText;
    }

    a:focus-visible::after {
      outline-color: Highlight;
    }
  }
`;
