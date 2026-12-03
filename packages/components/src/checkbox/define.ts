import { define } from '@heliumui/core/define';
import { UiCheckbox } from './checkbox.js';

export * from './checkbox.js';

define('ui-checkbox', UiCheckbox);

declare global {
  interface HTMLElementTagNameMap {
    'ui-checkbox': UiCheckbox;
  }
}
