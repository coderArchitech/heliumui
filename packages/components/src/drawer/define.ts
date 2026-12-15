import { define } from '@heliumui/core/define';
import { UiDrawer } from './drawer.js';

export * from './drawer.js';

define('ui-drawer', UiDrawer);

declare global {
  interface HTMLElementTagNameMap {
    'ui-drawer': UiDrawer;
  }
}
