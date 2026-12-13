import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).

export default css`
  :host {
    --_s: var(--ui-space-8);
    --ui-avatar-size: var(--_s);
    display: inline-flex;
    vertical-align: middle;
  }

  :host([size='sm']) {
    --_s: var(--ui-space-6);
  }

  :host([size='lg']) {
    --_s: var(--ui-space-12);
  }

  [role='group'] {
    display: flex;
    align-items: center;
  }

  ::slotted(*),
  [part='count'] {
    box-shadow: 0 0 0 calc(2 * var(--ui-border-width))
      var(--ui-avatar-group-ring-color, var(--ui-color-surface-default));
  }

  ::slotted(:not(:first-child)),
  [part='count'] {
    margin-inline-start: calc(-1 * var(--ui-avatar-group-overlap, var(--ui-avatar-size) / 4));
  }

  [part='count'] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: var(--ui-avatar-size);
    block-size: var(--ui-avatar-size);
    padding-inline: var(--ui-space-1);
    border-radius: var(--ui-radius-full);
    background: var(--ui-color-surface-sunken);
    color: var(--ui-color-text-default);
    font: var(--ui-font-label-md);
    font-size: calc(var(--ui-avatar-size) * 0.4);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  [part='count'][hidden] {
    display: none;
  }

  @media (forced-colors: active) {
    [part='count'] {
      border: 1px solid CanvasText;
    }
  }
`;
