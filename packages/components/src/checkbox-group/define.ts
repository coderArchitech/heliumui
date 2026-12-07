import { define } from '@heliumui/core/define';
import { UiCheckboxGroup } from './checkbox-group.js';

export * from './checkbox-group.js';

define('ui-checkbox-group', UiCheckboxGroup);

declare global {
  interface HTMLElementTagNameMap {
    'ui-checkbox-group': UiCheckboxGroup;
  }
}
