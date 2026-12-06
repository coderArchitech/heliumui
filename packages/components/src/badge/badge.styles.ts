import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).

export default css`
  :host {
    --_bg: var(--ui-color-surface-sunken);
    --_fg: var(--ui-color-text-default);
    --_border: var(--ui-color-border-subtle);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    vertical-align: middle;
    min-inline-size: 1.5em;
    padding-block: 0.125em;
    padding-inline: 0.5em;
    border: var(--ui-border-width) solid var(--ui-badge-border-color, var(--_border));
    border-radius: var(--ui-badge-radius, var(--ui-radius-full));
    background: var(--ui-badge-bg, var(--_bg));
    color: var(--ui-badge-color, var(--_fg));
    font: var(--ui-font-label-md);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  :host([size='sm']) {
    font: var(--ui-font-label-sm);
  }

  :host([size='lg']) {
    font: var(--ui-font-label-lg);
  }

  :host([variant='info']) {
    --_bg: var(--ui-color-feedback-info-bg);
    --_fg: var(--ui-color-feedback-info-fg);
    --_border: var(--ui-color-feedback-info-border);
  }

  :host([variant='success']) {
    --_bg: var(--ui-color-feedback-success-bg);
    --_fg: var(--ui-color-feedback-success-fg);
    --_border: var(--ui-color-feedback-success-border);
  }

  :host([variant='warning']) {
    --_bg: var(--ui-color-feedback-warning-bg);
    --_fg: var(--ui-color-feedback-warning-fg);
    --_border: var(--ui-color-feedback-warning-border);
  }

  :host([variant='danger']) {
    --_bg: var(--ui-color-feedback-danger-bg);
    --_fg: var(--ui-color-feedback-danger-fg);
    --_border: var(--ui-color-feedback-danger-border);
  }

  :host([dot]) {
    min-inline-size: 0;
    inline-size: 0.5em;
    block-size: 0.5em;
    padding: 0;
    border-color: transparent;
    background: var(--ui-badge-color, var(--_fg));
  }

  .vh {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    :host {
      border-color: CanvasText;
    }

    :host([dot]) {
      background: CanvasText;
    }
  }
`;
