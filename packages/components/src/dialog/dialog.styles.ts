import { css } from 'lit';

// A native modal <dialog> in the top layer (TDD §11), centred by the UA styles. Enter and exit
// fade and rise with `@starting-style` and `transition-behavior: allow-discrete`; durations come
// from motion tokens, which are 0 ms under reduced motion. Only opacity and transform animate.
export default css`
  :host {
    display: contents;
    --_w: var(--ui-dialog-width, 32rem);
  }

  :host([size='sm']) {
    --_w: var(--ui-dialog-width, 24rem);
  }

  :host([size='lg']) {
    --_w: var(--ui-dialog-width, 48rem);
  }

  dialog {
    --_pad: var(--ui-dialog-padding, var(--ui-space-inset-lg));
    box-sizing: border-box;
    flex-direction: column;
    inline-size: min(var(--_w), calc(100vw - 2 * var(--ui-space-4)));
    max-block-size: calc(100dvh - 2 * var(--ui-space-4));
    padding: 0;
    border: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: var(--ui-dialog-radius, var(--ui-radius-surface));
    background: var(--ui-dialog-bg, var(--ui-color-surface-overlay));
    box-shadow: var(--ui-elevation-overlay);
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
    opacity: 0;
    transform: translateY(var(--ui-space-2));
    transition:
      opacity var(--ui-motion-duration-base) var(--ui-motion-ease-standard),
      transform var(--ui-motion-duration-base) var(--ui-motion-ease-standard),
      overlay var(--ui-motion-duration-base) allow-discrete,
      display var(--ui-motion-duration-base) allow-discrete;
  }

  dialog[open] {
    display: flex;
    opacity: 1;
    transform: none;
  }

  @starting-style {
    dialog[open] {
      opacity: 0;
      transform: translateY(var(--ui-space-2));
    }
  }

  dialog::backdrop {
    background: var(--ui-color-backdrop);
  }

  dialog:focus-visible {
    outline: none;
  }

  @media (forced-colors: active) {
    dialog {
      border-color: CanvasText;
    }
  }
`;
