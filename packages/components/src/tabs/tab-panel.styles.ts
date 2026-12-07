import { css } from 'lit';

// The panel is focusable (tabindex 0 from ui-tabs, APG), so it draws the focus ring itself.
export default css`
  :host {
    display: block;
    padding: var(--ui-tab-panel-padding, var(--ui-space-4) 0);
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
    outline: none;
  }

  :host(:focus-visible) {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: var(--ui-focus-ring-offset);
  }

  @media (forced-colors: active) {
    :host(:focus-visible) {
      outline-color: Highlight;
    }
  }
`;
