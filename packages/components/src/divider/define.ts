import { define } from '@heliumui/core/define';
import { UiDivider } from './divider.js';

export * from './divider.js';

define('ui-divider', UiDivider);

declare global {
  interface HTMLElementTagNameMap {
    'ui-divider': UiDivider;
  }
}
