import { define } from '@heliumui/core/define';
import { UiToast } from './toast.js';
import { UiToastRegion } from './toast-region.js';

export * from './toast.js';
export * from './toast-region.js';
export * from './api.js';

define('ui-toast', UiToast);
define('ui-toast-region', UiToastRegion);

declare global {
  interface HTMLElementTagNameMap {
    'ui-toast': UiToast;
    'ui-toast-region': UiToastRegion;
  }
}
