import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// Shared by ui-side-nav-item and ui-side-nav-group: one row with an icon and a name.
export default css`
  :host {
    display: block;
  }

  [part='control'] {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--ui-space-gap-sm);
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: var(--ui-space-8);
    margin: 0;
    padding-block: var(--ui-space-1);
    padding-inline: var(--ui-space-2);
    border: 0;
    border-radius: var(--ui-radius-control);
    background: none;
    color: var(--ui-color-text-default);
    font: var(--ui-font-label-md);
    text-align: start;
    text-decoration: none;
  }

  a,
  button {
    cursor: pointer;
  }

  a:hover,
  button:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  :host([current]) [part='control'] {
    background: var(--ui-color-selection-bg);
    color: var(--ui-color-selection-fg);
  }

  ${focusRing('[part="control"]')}

  [part='icon']:not([hidden]) {
    display: inline-flex;
    flex: none;
    font-size: var(--ui-icon-size-md);
  }

  [part='label'] {
    flex: 1;
    min-inline-size: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  :host(:state(rail)) [part='control'] {
    justify-content: center;
    padding-inline: var(--ui-space-1);
  }

  :host(:state(rail)) [part='label'] {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  @media (forced-colors: active) {
    :host([current]) [part='control'] {
      forced-color-adjust: none;
      background: Highlight;
      color: HighlightText;
    }
  }
`;
