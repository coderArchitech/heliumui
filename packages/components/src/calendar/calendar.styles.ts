import { css } from 'lit';

// ui-calendar's frame around the shared month grid (calendar-view.styles.ts). The label takes
// the whole first row; the months follow side by side.
export default css`
  :host {
    display: inline-block;
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
  }

  [part='label'] {
    flex-basis: 100%;
    font: var(--ui-font-label-md);
  }
`;
