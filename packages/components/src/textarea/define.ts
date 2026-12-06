import { define } from '@heliumui/core/define';
import { UiTextarea } from './textarea.js';

export * from './textarea.js';

define('ui-textarea', UiTextarea);

declare global {
  interface HTMLElementTagNameMap {
    'ui-textarea': UiTextarea;
  }
}
