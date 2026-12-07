import { define } from '@heliumui/core/define';
import { UiStack } from './stack.js';

export * from './stack.js';

define('ui-stack', UiStack);

declare global {
  interface HTMLElementTagNameMap {
    'ui-stack': UiStack;
  }
}
