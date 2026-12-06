import { define } from '@heliumui/core/define';
import { UiSwitch } from './switch.js';

export * from './switch.js';

define('ui-switch', UiSwitch);

declare global {
  interface HTMLElementTagNameMap {
    'ui-switch': UiSwitch;
  }
}
