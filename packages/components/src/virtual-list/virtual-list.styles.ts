import { css } from 'lit';

// The host has a fixed block size; the body scrolls inside it with `contain: strict` (TDD §19).
// The spacer is as tall as every item together (`--_total`, capped and scaled by the
// controller); the rendered window is moved to `--_offset` with a transform. Every item is
// `--_size` high. The probe measures the density's row height. These variables are set
// through the CSSOM, so a strict CSP is fine.
export default css`
  :host {
    display: flex;
    flex-direction: column;
    block-size: var(--ui-virtual-list-height, 20rem);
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

  [part='body'] {
    flex: 1;
    min-block-size: 0;
    overflow-y: auto;
    contain: strict;
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-radius-surface);
    outline: none;
  }

  [part='body']:focus-visible {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: var(--ui-focus-ring-offset);
  }

  .spacer {
    position: relative;
    block-size: var(--_total, 0);
  }

  .window {
    position: absolute;
    inset-block-start: 0;
    inset-inline: 0;
    transform: translateY(var(--_offset, 0));
  }

  [role='listitem'] {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    block-size: var(--_size);
    padding-inline: var(--ui-virtual-list-item-padding, var(--ui-space-3));
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .probe {
    position: absolute;
    visibility: hidden;
    block-size: var(--ui-row-height, 36px);
    inline-size: 0;
  }

  @media (forced-colors: active) {
    [part='body'] {
      border-color: CanvasText;
    }

    [part='body']:focus-visible {
      outline-color: Highlight;
    }
  }
`;
