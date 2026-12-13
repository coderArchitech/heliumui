import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).

export default css`
  :host {
    --_i: var(--ui-space-12);
    --_g: var(--ui-space-gap-md);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--_g);
    padding: var(--ui-space-inset-lg);
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
    text-align: center;
  }

  :host([size='sm']) {
    --_i: var(--ui-space-8);
    --_g: var(--ui-space-gap-sm);
    padding: var(--ui-space-inset-md);
    font: var(--ui-font-body-sm);
  }

  :host([size='lg']) {
    --_i: var(--ui-space-16);
    --_g: var(--ui-space-gap-lg);
  }

  [part='icon'] {
    display: flex;
    color: var(--ui-empty-state-icon-color, var(--ui-color-text-muted));
    font-size: var(--ui-empty-state-icon-size, var(--_i));
    line-height: 1;
  }

  [part='label'],
  [part='body'] {
    max-inline-size: var(--ui-empty-state-max-width, 32rem);
  }

  [part='label'] {
    font: var(--ui-font-heading-sm);
  }

  :host([size='sm']) [part='label'] {
    font: var(--ui-font-label-lg);
  }

  :host([size='lg']) [part='label'] {
    font: var(--ui-font-heading-md);
  }

  [part='label'] ::slotted(*) {
    margin: 0;
    font: inherit;
  }

  [part='body'] {
    color: var(--ui-color-text-muted);
  }

  [part='body'] ::slotted(*) {
    margin-block: 0;
  }

  [part='footer'] {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--ui-space-gap-sm);
  }

  [hidden] {
    display: none;
  }

  @media (forced-colors: active) {
    [part='icon'],
    [part='body'] {
      color: CanvasText;
    }
  }
`;
