import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).
// The same rules exist as classes in src/styles/layout.css; stack.test.ts checks they match.

export default css`
  :host {
    --_gap: var(--ui-space-gap-md);
    display: flex;
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
    gap: var(--ui-stack-gap, var(--_gap));
  }

  :host([direction='row']) {
    flex-direction: row;
  }

  :host([wrap]) {
    flex-wrap: wrap;
  }

  :host([gap='none']) {
    --_gap: 0;
  }

  :host([gap='sm']) {
    --_gap: var(--ui-space-gap-sm);
  }

  :host([gap='lg']) {
    --_gap: var(--ui-space-gap-lg);
  }

  :host([align='start']) {
    align-items: flex-start;
  }

  :host([align='center']) {
    align-items: center;
  }

  :host([align='end']) {
    align-items: flex-end;
  }

  :host([align='baseline']) {
    align-items: baseline;
  }

  :host([justify='center']) {
    justify-content: center;
  }

  :host([justify='end']) {
    justify-content: flex-end;
  }

  :host([justify='between']) {
    justify-content: space-between;
  }
`;
