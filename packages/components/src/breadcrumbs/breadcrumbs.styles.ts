import { css } from 'lit';

export default css`
  :host {
    display: block;
  }

  [part='body'] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--ui-breadcrumbs-gap, var(--ui-space-gap-sm));
  }
`;
