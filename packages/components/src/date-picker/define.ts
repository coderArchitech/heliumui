import { define } from '@heliumui/core/define';

import { UiDatePicker } from './date-picker.js';

export * from './date-picker.js';

define('ui-date-picker', UiDatePicker);

declare global {
  interface HTMLElementTagNameMap {
    'ui-date-picker': UiDatePicker;
  }
}
