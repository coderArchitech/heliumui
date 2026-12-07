import { define } from '@heliumui/core/define';
import { UiField } from './field.js';

export * from './field.js';

define('ui-field', UiField);

declare global {
  interface HTMLElementTagNameMap {
    'ui-field': UiField;
  }
}
