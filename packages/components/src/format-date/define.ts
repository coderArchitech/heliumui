import { define } from '@heliumui/core/define';
import { UiFormatDate } from './format-date.js';

export * from './format-date.js';

define('ui-format-date', UiFormatDate);

declare global {
  interface HTMLElementTagNameMap {
    'ui-format-date': UiFormatDate;
  }
}
