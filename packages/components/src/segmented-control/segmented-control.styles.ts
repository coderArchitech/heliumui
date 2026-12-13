import { css } from 'lit';

// Adds the segmented look to ui-radio-group's styles: the body is a sunken track that holds
// the segments in a row, with a danger border while the error shows. The size sets the
// segment height (`--_sh`) and font (`--_sf`), which the segments read (they inherit).
export default css`
  :host {
    --_sh: calc(var(--ui-control-height-md) - var(--ui-space-1) - 2 * var(--ui-border-width));
    --_sf: var(--ui-font-label-md);
  }

  :host([size='sm']) {
    --_sh: calc(var(--ui-control-height-sm) - var(--ui-space-1) - 2 * var(--ui-border-width));
    --_sf: var(--ui-font-label-sm);
  }

  :host([size='lg']) {
    --_sh: calc(var(--ui-control-height-lg) - var(--ui-space-1) - 2 * var(--ui-border-width));
    --_sf: var(--ui-font-label-lg);
  }

  [part='body'],
  :host([orientation='horizontal']) [part='body'] {
    display: inline-flex;
    flex-flow: row nowrap;
    align-items: stretch;
    gap: calc(var(--ui-space-1) / 2);
    box-sizing: border-box;
    max-inline-size: 100%;
    padding: calc(var(--ui-space-1) / 2);
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-segmented-control-radius, var(--ui-radius-control));
    background: var(--ui-segmented-control-bg, var(--ui-color-surface-sunken));
  }

  :host([orientation='vertical']) [part='body'] {
    flex-direction: column;
  }

  :host(:state(user-invalid)) [part='body'] {
    border-color: var(--ui-color-border-danger);
  }

  @media (forced-colors: active) {
    [part='body'] {
      border-color: CanvasText;
    }
  }
`;
