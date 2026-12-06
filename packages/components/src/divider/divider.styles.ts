import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).

export default css`
  :host {
    --_c: var(--ui-divider-color, var(--ui-color-border-subtle));
    --_w: var(--ui-divider-width, var(--ui-border-width));
    --_s: var(--ui-divider-spacing, var(--ui-space-gap-md));
    display: block;
    margin-block: var(--_s);
    color: var(--ui-color-text-muted);
    font: var(--ui-font-label-sm);
  }

  :host([orientation='vertical']) {
    display: inline-flex;
    align-self: stretch;
    vertical-align: middle;
    min-block-size: 1lh;
    margin-block: 0;
    margin-inline: var(--_s);
  }

  [role='separator'] {
    display: flex;
    flex: 1;
    align-items: center;
  }

  :host([orientation='vertical']) [role='separator'] {
    flex-direction: column;
  }

  [role='separator']::before,
  [role='separator']::after {
    content: '';
    flex: 1;
    border-block-start: var(--_w) solid var(--_c);
  }

  :host([orientation='vertical']) [role='separator']::before,
  :host([orientation='vertical']) [role='separator']::after {
    border-block-start: 0;
    border-inline-start: var(--_w) solid var(--_c);
  }

  [part='label'] {
    padding-inline: var(--ui-space-gap-sm);
  }

  :host([orientation='vertical']) [part='label'] {
    padding-block: var(--ui-space-gap-sm);
    padding-inline: 0;
  }

  @media (forced-colors: active) {
    [role='separator']::before,
    [role='separator']::after {
      border-color: CanvasText;
    }
  }
`;
