import { css } from 'lit';

// The native <summary> is the button: a full-width row at least 24px high (WCAG 2.5.8) with
// the label, an optional suffix and a chevron at the inline end that turns when open. The
// native disclosure marker is removed. Separators between items come from ui-accordion.
export default css`
  :host {
    display: block;
    --_padding: var(--ui-details-padding, var(--ui-space-3));
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
  }

  [part='header'] {
    display: flex;
    align-items: center;
    gap: var(--ui-space-2);
    min-block-size: max(24px, var(--ui-control-height-md));
    padding: var(--_padding);
    border-radius: var(--ui-radius-sm);
    font: var(--ui-font-label-md);
    list-style: none;
    cursor: pointer;
    outline: none;
  }

  [part='header']::-webkit-details-marker {
    display: none;
  }

  [part='header']:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  [part='header']:focus-visible {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: calc(-1 * var(--ui-focus-ring-width));
  }

  [part='label'] {
    flex: 1;
    min-inline-size: 0;
  }

  [part='icon'] {
    flex: none;
    color: var(--ui-color-text-muted);
    font-size: var(--ui-icon-size-md);
    transition: transform var(--ui-motion-duration-fast) var(--ui-motion-ease-standard);
  }

  :host(:state(open)) [part='icon'] {
    transform: rotate(180deg);
  }

  [part='body'] {
    padding-inline: var(--_padding);
    padding-block-end: var(--_padding);
  }

  :host([disabled]) [part='header'] {
    color: var(--ui-color-text-disabled);
    background: none;
    cursor: not-allowed;
  }

  @media (prefers-reduced-motion: reduce) {
    [part='icon'] {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    [part='header']:focus-visible {
      outline-color: Highlight;
    }

    [part='icon'] {
      color: CanvasText;
    }

    :host([disabled]) [part='header'] {
      color: GrayText;
    }
  }
`;
