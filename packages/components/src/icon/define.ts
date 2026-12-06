import { define } from '@heliumui/core/define';
import { UiIcon } from './icon.js';

export * from './icon.js';

define('ui-icon', UiIcon);

declare global {
  interface HTMLElementTagNameMap {
    'ui-icon': UiIcon;
  }
}
