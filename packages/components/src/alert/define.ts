import { define } from '@heliumui/core/define';
import { UiAlert } from './alert.js';

export * from './alert.js';

define('ui-alert', UiAlert);

declare global {
  interface HTMLElementTagNameMap {
    'ui-alert': UiAlert;
  }
}
