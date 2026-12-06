import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// The native checkbox (role="switch") is the track, with the thumb laid over its inline start
// (the same flex overlap as ui-checkbox's glyph). When on, the thumb slides to the inline end:
// a transform, so only compositing runs; --_dir mirrors it in right-to-left text. The whole
// label row is the target, at least 24px high (WCAG 2.5.8).
export default css`
  :host {
    display: block;
    --_h: var(--ui-switch-height, var(--ui-icon-size-md));
    --_font: var(--ui-font-body-md);
    --_dir: 1;
    color: var(--ui-color-text-default);
  }

  :host(:dir(rtl)) {
    --_dir: -1;
  }

  :host([size='sm']) {
    --_h: var(--ui-switch-height, var(--ui-icon-size-sm));
    --_font: var(--ui-font-body-sm);
  }

  :host([size='lg']) {
    --_h: var(--ui-switch-height, var(--ui-icon-size-lg));
  }

  label {
    display: flex;
    inline-size: fit-content;
    align-items: center;
    gap: var(--ui-space-2);
    min-block-size: 24px;
    font: var(--_font);
    cursor: pointer;
  }

  .track {
    display: flex;
    flex: none;
    align-items: center;
    --_w: var(--ui-switch-width, calc(2 * var(--_h, 1em)));
    /* Thumb diameter: the track height less a border-width inset on each side. */
    --_t: calc(var(--_h, 1em) - 4 * var(--ui-border-width));
  }

  [part='control'] {
    appearance: none;
    inline-size: var(--_w);
    block-size: var(--_h, 1em);
    margin: 0;
    border: var(--ui-border-width) solid transparent;
    border-radius: var(--ui-radius-full);
    background: var(--ui-color-border-strong);
    cursor: inherit;
    transition: background-color var(--ui-motion-duration-fast) var(--ui-motion-ease-standard);
  }

  ${focusRing('[part="control"]')}

  [part='icon'] {
    flex: none;
    inline-size: var(--_t);
    block-size: var(--_t);
    margin-inline-start: calc(-1 * var(--_w) + 2 * var(--ui-border-width));
    border-radius: var(--ui-radius-full);
    background: var(--ui-color-control-bg);
    pointer-events: none;
    transition: transform var(--ui-motion-duration-fast) var(--ui-motion-ease-standard);
  }

  /* Spacer, so the label starts after the track, not after the thumb. */
  .track::after {
    content: '';
    flex: none;
    inline-size: calc(var(--_w) - var(--_t) - 2 * var(--ui-border-width));
  }

  :host(:state(checked)) [part='control'] {
    background: var(--ui-switch-checked-bg, var(--ui-color-action-primary-bg));
  }

  :host(:state(checked)) [part='icon'] {
    background: var(--ui-color-action-primary-fg);
    transform: translateX(calc(var(--_dir) * (var(--_w) - var(--_t) - 4 * var(--ui-border-width))));
  }

  :host(:state(user-invalid)) [part='control'] {
    border-color: var(--ui-color-border-danger);
  }

  [part='hint'],
  [part='error'] {
    margin-block-start: var(--ui-space-1);
    margin-inline-start: calc(var(--ui-switch-width, calc(2 * var(--_h))) + var(--ui-space-2));
    font: var(--ui-font-body-sm);
  }

  [part='hint'] {
    color: var(--ui-color-text-muted);
  }

  [part='error'] {
    color: var(--ui-color-text-danger);
  }

  [part='error']:empty {
    margin-block-start: 0;
  }

  :host([disabled]) label,
  :host(:disabled) label {
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  :host([disabled]) .track,
  :host(:disabled) .track {
    opacity: var(--ui-opacity-disabled);
  }

  @media (prefers-reduced-motion: reduce) {
    [part='control'],
    [part='icon'] {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    [part='control'] {
      border-color: CanvasText;
      background: Canvas;
    }

    [part='icon'] {
      background: CanvasText;
    }

    :host(:state(checked)) [part='control'] {
      border-color: Highlight;
      background: Highlight;
    }

    :host(:state(checked)) [part='icon'] {
      background: HighlightText;
    }

    :host([disabled]) [part='control'],
    :host(:disabled) [part='control'] {
      border-color: GrayText;
    }

    :host([disabled]) [part='icon'],
    :host(:disabled) [part='icon'] {
      background: GrayText;
    }

    :host([disabled]) label,
    :host(:disabled) label {
      color: GrayText;
    }
  }
`;
