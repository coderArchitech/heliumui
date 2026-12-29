import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).
// Both buttons are at least 24 × 24 px (WCAG 2.5.8).

export default css`
  :host {
    --_bg: var(--ui-tag-bg, var(--ui-color-surface-sunken));
    --_fg: var(--ui-tag-color, var(--ui-color-text-default));
    display: inline-flex;
    align-items: center;
    vertical-align: middle;
    max-inline-size: 100%;
    min-block-size: 24px;
    border: var(--ui-border-width) solid var(--ui-tag-border-color, var(--ui-color-border-default));
    border-radius: var(--ui-tag-radius, var(--ui-radius-full));
    background: var(--_bg);
    color: var(--_fg);
    font: var(--ui-font-label-md);
  }

  :host([size='sm']) {
    font: var(--ui-font-label-sm);
  }

  :host([size='lg']) {
    font: var(--ui-font-label-lg);
  }

  :host([selected][selectable]) {
    --_bg: var(--ui-tag-bg, var(--ui-color-selection-bg));
    --_fg: var(--ui-tag-color, var(--ui-color-selection-fg));
  }

  :host([disabled]:is([removable], [selectable])) {
    opacity: var(--ui-opacity-disabled);
  }

  button {
    margin: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  button:disabled {
    cursor: not-allowed;
  }

  [part='label'],
  [part='control'] {
    display: block;
    align-self: stretch;
    align-content: center;
    min-inline-size: 0;
    padding-block: 0.125em;
    padding-inline: 0.625em;
    border-radius: inherit;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  [part='icon'] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    inline-size: 24px;
    block-size: 24px;
    margin-inline: -0.375em 0.125em;
    padding: 0;
    border-radius: var(--ui-radius-full);
  }

  :host([selectable]) [part='icon'] {
    margin-inline-start: -0.5em;
  }

  button:hover:enabled {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  ${focusRing('button')}

  @media (forced-colors: active) {
    :host {
      border-color: CanvasText;
    }

    :host([selected][selectable]) {
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }
  }
`;
