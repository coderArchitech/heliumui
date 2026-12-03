import { define } from '@heliumui/core/define';
import { UiButton } from './button.js';

export * from './button.js';

define('ui-button', UiButton);

declare global {
  interface HTMLElementTagNameMap {
    'ui-button': UiButton;
  }
}
