import { css } from 'lit';

export default css`
  :host {
    display: block;
  }

  :host([collapsed]) {
    inline-size: fit-content;
  }

  [part='body'] {
    display: flex;
    flex-direction: column;
    gap: var(--ui-space-1);
  }
`;
