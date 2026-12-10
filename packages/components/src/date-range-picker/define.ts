import { define } from '@heliumui/core/define';

import { UiDateRangePicker } from './date-range-picker.js';

export * from './date-range-picker.js';

define('ui-date-range-picker', UiDateRangePicker);

declare global {
  interface HTMLElementTagNameMap {
    'ui-date-range-picker': UiDateRangePicker;
  }
}
