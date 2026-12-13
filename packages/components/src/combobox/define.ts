import { define } from '@heliumui/core/define';
import { UiCombobox } from './combobox.js';

export * from './combobox.js';

define('ui-combobox', UiCombobox);

declare global {
  interface HTMLElementTagNameMap {
    'ui-combobox': UiCombobox;
  }
}
