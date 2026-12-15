import { css } from 'lit';

// The drawer is a modal <dialog> or a `popover="manual"` panel in the top layer (TDD §11),
// pinned to one edge of the viewport. Insets are physical and mirrored with
// `:host(:dir(rtl))` rules: logical insets follow the top layer's containing block, which is
// left to right unless the root element is not (the overlay placement rule in TDD §11). It
// slides in and out with `@starting-style` and `transition-behavior: allow-discrete`;
// durations come from motion tokens, which are 0 ms under reduced motion. Only transform
// animates. The closed offset is a custom property set per placement on the host, so the
// open rule always wins over it.
export default css`
  :host {
    display: contents;
    --_from: translateX(100%);
  }

  :host(:dir(rtl)),
  :host([placement='start']) {
    --_from: translateX(-100%);
  }

  :host(:dir(rtl)[placement='start']) {
    --_from: translateX(100%);
  }

  :host([placement='bottom']) {
    --_from: translateY(100%);
  }

  [part='panel'] {
    --_pad: var(--ui-drawer-padding, var(--ui-space-inset-lg));
    position: fixed;
    inset: 0 0 0 auto;
    box-sizing: border-box;
    flex-direction: column;
    inline-size: min(var(--ui-drawer-size, 24rem), 100%);
    max-inline-size: 100%;
    block-size: 100%;
    max-block-size: 100%;
    margin: 0;
    padding: 0;
    overflow: hidden;
    border: 0;
    border-inline-start: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-radius: 0;
    background: var(--ui-drawer-bg, var(--ui-color-surface-overlay));
    box-shadow: var(--ui-elevation-overlay);
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
    transform: var(--_from);
    transition:
      transform var(--ui-motion-duration-base) var(--ui-motion-ease-standard),
      overlay var(--ui-motion-duration-base) allow-discrete,
      display var(--ui-motion-duration-base) allow-discrete;
  }

  :host(:dir(rtl)) [part='panel'],
  :host([placement='start']) [part='panel'] {
    inset: 0 auto 0 0;
  }

  :host(:dir(rtl)[placement='start']) [part='panel'] {
    inset: 0 0 0 auto;
  }

  :host([placement='start']) [part='panel'] {
    border-inline-start: 0;
    border-inline-end: var(--ui-border-width) solid var(--ui-color-border-subtle);
  }

  :host([placement='bottom']) [part='panel'] {
    inset: auto 0 0;
    inline-size: 100%;
    block-size: var(--ui-drawer-size, auto);
    max-block-size: calc(100% - var(--ui-space-12));
    border: 0;
    border-block-start: var(--ui-border-width) solid var(--ui-color-border-subtle);
    border-start-start-radius: var(--ui-radius-surface);
    border-start-end-radius: var(--ui-radius-surface);
  }

  [part='panel']:is([open], :popover-open) {
    display: flex;
    transform: none;
  }

  @starting-style {
    [part='panel']:is([open], :popover-open) {
      transform: var(--_from);
    }
  }

  [part='panel']::backdrop {
    background: var(--ui-color-backdrop);
  }

  [part='panel']:focus-visible {
    outline: none;
  }

  @media (forced-colors: active) {
    [part='panel'] {
      border-color: CanvasText;
    }
  }
`;
