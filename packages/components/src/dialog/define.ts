import { define } from '@heliumui/core/define';
import { UiDialog } from './dialog.js';

export * from './dialog.js';
export * from './helpers.js';

define('ui-dialog', UiDialog);

declare global {
  interface HTMLElementTagNameMap {
    'ui-dialog': UiDialog;
  }
}
