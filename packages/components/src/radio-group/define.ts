import { define } from '@heliumui/core/define';
import { UiRadio } from './radio.js';
import { UiRadioGroup } from './radio-group.js';

export * from './radio.js';
export * from './radio-group.js';

define('ui-radio-group', UiRadioGroup);
define('ui-radio', UiRadio);

declare global {
  interface HTMLElementTagNameMap {
    'ui-radio-group': UiRadioGroup;
    'ui-radio': UiRadio;
  }
}
