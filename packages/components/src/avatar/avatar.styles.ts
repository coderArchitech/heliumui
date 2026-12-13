import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).

export default css`
  :host {
    --_s: var(--ui-space-8);
    --_r: var(--ui-radius-full);
    display: inline-flex;
    flex: none;
    vertical-align: middle;
    inline-size: var(--ui-avatar-size, var(--_s));
    block-size: var(--ui-avatar-size, var(--_s));
    border-radius: var(--ui-avatar-radius, var(--_r));
    overflow: hidden;
    background: var(--ui-avatar-bg, var(--ui-color-selection-bg));
    color: var(--ui-avatar-color, var(--ui-color-selection-fg));
    font: var(--ui-font-label-md);
    font-size: calc(var(--ui-avatar-size, var(--_s)) * 0.4);
    line-height: 1;
    user-select: none;
  }

  :host([size='sm']) {
    --_s: var(--ui-space-6);
  }

  :host([size='lg']) {
    --_s: var(--ui-space-12);
  }

  :host([shape='square']) {
    --_r: var(--ui-radius-md);
  }

  .f {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
  }

  img {
    inline-size: 100%;
    block-size: 100%;
    object-fit: cover;
  }

  .initials {
    white-space: nowrap;
  }

  [part='icon'] {
    display: inline-flex;
    font-size: 1.5em;
  }

  @media (forced-colors: active) {
    :host {
      border: 1px solid CanvasText;
    }
  }
`;
