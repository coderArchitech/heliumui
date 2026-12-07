import { define } from '@heliumui/core/define';
import { UiOption } from './option.js';
import { UiOptionGroup } from './option-group.js';
import { UiSelect } from './select.js';

export * from './option.js';
export * from './option-group.js';
export * from './select.js';

define('ui-select', UiSelect);
define('ui-option-group', UiOptionGroup);
define('ui-option', UiOption);

declare global {
  interface HTMLElementTagNameMap {
    'ui-select': UiSelect;
    'ui-option-group': UiOptionGroup;
    'ui-option': UiOption;
  }
}
