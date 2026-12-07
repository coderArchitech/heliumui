import { css } from 'lit';

// A heading above the group's options; groups after the first are set apart by a rule.
export default css`
  :host {
    display: block;
  }

  :host(:not(:first-child)) {
    margin-block-start: var(--ui-space-1);
    padding-block-start: var(--ui-space-1);
    border-block-start: var(--ui-border-width) solid var(--ui-color-border-subtle);
  }

  [part='label'] {
    padding-block: var(--ui-space-1);
    padding-inline: var(--ui-space-2);
    color: var(--ui-color-text-muted);
    font: var(--ui-font-label-sm);
  }

  @media (forced-colors: active) {
    :host(:not(:first-child)) {
      border-color: CanvasText;
    }
  }
`;
