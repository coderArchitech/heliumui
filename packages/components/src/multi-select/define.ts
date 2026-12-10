import { define } from '@heliumui/core/define';
import { UiMultiSelect } from './multi-select.js';

export * from './multi-select.js';

define('ui-multi-select', UiMultiSelect);

declare global {
  interface HTMLElementTagNameMap {
    'ui-multi-select': UiMultiSelect;
  }
}
