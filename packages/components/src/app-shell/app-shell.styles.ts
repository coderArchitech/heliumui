import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// No comments inside the CSS (they ship).
// A grid of four areas. The host is an inline-size container, so the narrow layout follows the
// shell's own width (48rem): one column, the navigation button in the header, and the
// navigation above the main content only while `nav-open`. The skip link is visually hidden
// until it has focus. Empty regions carry `hidden`.

export default css`
  :host {
    position: relative;
    display: block;
    container-type: inline-size;
  }

  .shell {
    display: grid;
    grid-template:
      'header header' auto 'nav main' 1fr 'footer footer' auto / var(
        --ui-app-shell-nav-width,
        16rem
      )
      minmax(0, 1fr);
    min-block-size: var(--ui-app-shell-min-height, 100dvh);
    background: var(--ui-color-surface-default);
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
  }

  .shell:not([data-nav]) {
    grid-template: 'header' auto 'main' 1fr 'footer' auto / minmax(0, 1fr);
  }

  [part='header'] {
    grid-area: header;
    display: flex;
    align-items: center;
    gap: var(--ui-space-gap-md);
    padding: var(--ui-space-inset-sm) var(--ui-space-inset-md);
    border-block-end: var(--ui-border-width) solid var(--ui-color-border-subtle);
    background: var(--ui-color-surface-raised);
  }

  [part='nav'] {
    grid-area: nav;
    padding: var(--ui-space-inset-md);
    overflow-y: auto;
    border-inline-end: var(--ui-border-width) solid var(--ui-color-border-subtle);
    background: var(--ui-color-surface-sunken);
  }

  [part='body'] {
    grid-area: main;
    min-inline-size: 0;
    padding: var(--ui-space-inset-lg);
    outline: none;
  }

  [part='footer'] {
    grid-area: footer;
    padding: var(--ui-space-inset-sm) var(--ui-space-inset-md);
    border-block-start: var(--ui-border-width) solid var(--ui-color-border-subtle);
    color: var(--ui-color-text-muted);
    font: var(--ui-font-body-sm);
  }

  [part][hidden] {
    display: none;
  }

  [part='control'] {
    display: none;
    flex: none;
    align-items: center;
    justify-content: center;
    min-inline-size: var(--ui-control-height-md);
    min-block-size: var(--ui-control-height-md);
    padding: 0;
    border: none;
    border-radius: var(--ui-radius-control);
    background: transparent;
    color: var(--ui-color-text-default);
    font-size: var(--ui-icon-size-md);
    cursor: pointer;
  }

  [part='control']:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  .skip {
    position: absolute;
    inset-block-start: var(--ui-space-2);
    inset-inline-start: var(--ui-space-2);
    z-index: 1;
    padding: var(--ui-space-inset-sm);
    border-radius: var(--ui-radius-control);
    background: var(--ui-color-surface-raised);
    color: var(--ui-color-text-link);
    font: var(--ui-font-label-md);
  }

  .skip:not(:focus) {
    padding: 0;
    clip-path: inset(50%);
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
  }

  ${focusRing('[part="control"]')}
  ${focusRing('.skip')}

  @container (inline-size < 48rem) {
    .shell[data-nav] {
      grid-template: 'header' auto 'nav' auto 'main' 1fr 'footer' auto / minmax(0, 1fr);
    }

    [part='control'] {
      display: inline-flex;
    }

    [part='nav'] {
      border-inline-end: none;
      border-block-end: var(--ui-border-width) solid var(--ui-color-border-subtle);
    }

    :host(:not([nav-open])) [part='nav'] {
      display: none;
    }
  }

  @media (forced-colors: active) {
    [part='header'],
    [part='nav'],
    [part='footer'] {
      border-color: CanvasText;
    }

    .skip {
      border: var(--ui-border-width) solid LinkText;
    }
  }
`;
