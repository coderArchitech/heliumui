import { define } from '@heliumui/core/define';
import { UiVisuallyHidden } from './visually-hidden.js';

export * from './visually-hidden.js';

define('ui-visually-hidden', UiVisuallyHidden);

declare global {
  interface HTMLElementTagNameMap {
    'ui-visually-hidden': UiVisuallyHidden;
  }
}
