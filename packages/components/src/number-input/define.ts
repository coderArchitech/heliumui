import { define } from '@heliumui/core/define';
import { UiNumberInput } from './number-input.js';

export * from './number-input.js';

define('ui-number-input', UiNumberInput);

declare global {
  interface HTMLElementTagNameMap {
    'ui-number-input': UiNumberInput;
  }
}
