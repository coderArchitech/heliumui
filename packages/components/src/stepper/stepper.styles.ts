import { css } from 'lit';

export default css`
  :host {
    display: block;
  }

  [part='body'] {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: var(--ui-space-gap-sm);
  }

  :host([orientation='vertical']) [part='body'] {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
    gap: 0;
  }
`;
