import { css } from 'lit';

// The body scrolls inside its largest block size with `contain: content`. A virtual list
// (over 100 items) gives the spacer the block size of every item together (`--_total`,
// capped and scaled by the controller), moves the rendered window to `--_offset` with a
// transform and gives every item `--_size`. These variables are set through the CSSOM, so a
// strict CSP is fine. Focus stays on the body; the current item shows the focus ring.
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

  [part='body'] {
    max-block-size: var(--ui-list-max-height, 20rem);
    overflow-y: auto;
    contain: content;
    padding: var(--ui-space-1);
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-radius-surface);
    background: var(--ui-color-surface-default);
    outline: none;
  }

  [part='body']:focus-visible:not(:has([data-active])) {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: var(--ui-focus-ring-offset);
  }

  .spacer {
    block-size: var(--_total, auto);
  }

  .window {
    transform: translateY(var(--_offset, 0));
  }

  [role='option'] {
    display: flex;
    align-items: center;
    gap: var(--ui-space-2);
    box-sizing: border-box;
    block-size: var(--_size, auto);
    min-block-size: max(24px, var(--ui-row-height, 36px));
    padding-block: var(--ui-space-1);
    padding-inline: var(--ui-list-item-padding, var(--ui-space-3));
    border-radius: var(--ui-radius-sm);
    cursor: pointer;
  }

  [role='option']:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  [role='option'][aria-selected='true'] {
    background: var(--ui-color-selection-bg);
    color: var(--ui-color-selection-fg);
  }

  [part='body']:focus-visible [data-active] {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: calc(-1 * var(--ui-focus-ring-width));
  }

  [role='option'][aria-disabled='true'] {
    background: none;
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  .check {
    display: inline-flex;
    flex: none;
    inline-size: 1em;
    font-size: var(--ui-icon-size-sm);
  }

  .content {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-inline-size: 0;
  }

  .text,
  .description {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .description {
    color: var(--ui-color-text-muted);
    font: var(--ui-font-body-sm);
  }

  [aria-selected='true'] .description,
  [aria-disabled='true'] .description {
    color: inherit;
  }

  @media (forced-colors: active) {
    [part='body'] {
      border-color: CanvasText;
    }

    [part='body']:focus-visible:not(:has([data-active])),
    [part='body']:focus-visible [data-active] {
      outline-color: Highlight;
    }

    [role='option'][aria-selected='true'] {
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }

    [role='option'][aria-disabled='true'] {
      color: GrayText;
    }

    [part='body']:focus-visible [aria-selected='true'][data-active] {
      outline-color: CanvasText;
    }
  }
`;
