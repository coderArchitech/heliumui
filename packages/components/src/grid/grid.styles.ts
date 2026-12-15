import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).
// Each column is at least the minimum width (never wider than the grid). With `columns`, it is
// also at least 1/N of the width less the gaps, so at most N columns fit; `auto-fill` then
// drops columns as the grid narrows, with no media or container queries. `--_cols` falls back
// to 1 for a `columns` value outside 1-12.

export default css`
  :host {
    --_gap: var(--ui-space-gap-md);
    --_g: var(--ui-grid-gap, var(--_gap));
    --_min: min(100%, var(--ui-grid-min-column-width, 16rem));
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(var(--_min), 1fr));
    align-items: stretch;
    gap: var(--_g);
  }

  :host([columns]) {
    grid-template-columns: repeat(
      auto-fill,
      minmax(max(var(--_min), (100% - (var(--_cols, 1) - 1) * var(--_g)) / var(--_cols, 1)), 1fr)
    );
  }

  :host([columns='1']) {
    --_cols: 1;
  }

  :host([columns='2']) {
    --_cols: 2;
  }

  :host([columns='3']) {
    --_cols: 3;
  }

  :host([columns='4']) {
    --_cols: 4;
  }

  :host([columns='5']) {
    --_cols: 5;
  }

  :host([columns='6']) {
    --_cols: 6;
  }

  :host([columns='7']) {
    --_cols: 7;
  }

  :host([columns='8']) {
    --_cols: 8;
  }

  :host([columns='9']) {
    --_cols: 9;
  }

  :host([columns='10']) {
    --_cols: 10;
  }

  :host([columns='11']) {
    --_cols: 11;
  }

  :host([columns='12']) {
    --_cols: 12;
  }

  :host([gap='none']) {
    --_gap: 0px;
  }

  :host([gap='sm']) {
    --_gap: var(--ui-space-gap-sm);
  }

  :host([gap='lg']) {
    --_gap: var(--ui-space-gap-lg);
  }

  :host([align='start']) {
    align-items: start;
  }

  :host([align='center']) {
    align-items: center;
  }

  :host([align='end']) {
    align-items: end;
  }
`;
