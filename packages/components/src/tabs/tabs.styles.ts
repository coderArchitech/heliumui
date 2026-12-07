import { css } from 'lit';

// Horizontal: the label, then the strip (a line under it), then the panels. The tab list
// scrolls on the inline axis when the tabs do not fit; scroll buttons show only in the
// `overflow` state. Vertical: the strip sits at the inline start of the panels.
export default css`
  :host {
    display: block;
    --_border: var(--ui-tabs-border-color, var(--ui-color-border-subtle));
  }

  [part='label'] {
    margin-block-end: var(--ui-space-2);
    color: var(--ui-color-text-default);
    font: var(--ui-font-label-md);
  }

  [part='label'][hidden] {
    display: none;
  }

  [part='header'] {
    display: flex;
    align-items: stretch;
    border-block-end: var(--ui-border-width) solid var(--_border);
  }

  [role='tablist'] {
    display: flex;
    flex: 1;
    gap: var(--ui-space-1);
    min-inline-size: 0;
    overflow-x: auto;
    scrollbar-width: none;
    scroll-behavior: smooth;
  }

  .scroll {
    display: none;
    flex: none;
    align-items: center;
    justify-content: center;
    min-inline-size: 24px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ui-color-text-muted);
    font-size: var(--ui-icon-size-md);
    cursor: pointer;
  }

  .scroll:hover {
    color: var(--ui-color-text-default);
  }

  :host(:dir(rtl)) .scroll svg {
    transform: scaleX(-1);
  }

  :host(:state(overflow)) .scroll {
    display: inline-flex;
  }

  :host([orientation='vertical']) {
    display: flex;
    align-items: flex-start;
  }

  :host([orientation='vertical']) [part='header'] {
    flex: none;
    border-block-end: 0;
    border-inline-end: var(--ui-border-width) solid var(--_border);
  }

  :host([orientation='vertical']) [role='tablist'] {
    flex-direction: column;
    overflow: visible;
  }

  :host([orientation='vertical']) [part='body'] {
    flex: 1;
    min-inline-size: 0;
    padding-inline-start: var(--ui-space-4);
  }

  @media (prefers-reduced-motion: reduce) {
    [role='tablist'] {
      scroll-behavior: auto;
    }
  }

  @media (forced-colors: active) {
    [part='header'] {
      border-color: CanvasText;
    }

    .scroll {
      color: ButtonText;
    }
  }
`;
