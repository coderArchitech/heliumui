import { css } from 'lit';

export default css`
  :host {
    display: block;
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
  }

  [part='label'] {
    margin-block-end: var(--ui-space-2);
    font: var(--ui-font-label-md);
  }

  [part='label'][hidden] {
    display: none;
  }
`;
