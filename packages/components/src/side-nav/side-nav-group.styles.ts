import { css } from 'lit';

export default css`
  [part='body'] {
    display: flex;
    flex-direction: column;
    gap: var(--ui-space-1);
    margin-block-start: var(--ui-space-1);
    padding-inline-start: var(
      --ui-side-nav-indent,
      calc(var(--ui-icon-size-md) + var(--ui-space-gap-sm))
    );
  }

  [part='body'][hidden] {
    display: none;
  }

  [part='suffix'] {
    flex: none;
    transition: transform var(--ui-motion-duration-fast) var(--ui-motion-ease-standard);
  }

  [aria-expanded='true'] [part='suffix'] {
    transform: rotate(180deg);
  }

  :host(:state(rail)) [part='body'] {
    padding-inline-start: 0;
  }

  :host(:state(rail)) [part='suffix'] {
    display: none;
  }
`;
