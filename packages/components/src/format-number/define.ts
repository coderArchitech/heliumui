import { define } from '@heliumui/core/define';
import { UiFormatNumber } from './format-number.js';

export * from './format-number.js';

define('ui-format-number', UiFormatNumber);

declare global {
  interface HTMLElementTagNameMap {
    'ui-format-number': UiFormatNumber;
  }
}
