import { define } from '@heliumui/core/define';
import { UiInput } from './input.js';

export * from './input.js';

define('ui-input', UiInput);

declare global {
  interface HTMLElementTagNameMap {
    'ui-input': UiInput;
  }
}
