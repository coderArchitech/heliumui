import { define } from '@heliumui/core/define';
// The menu items: `ui-menu-item` and `ui-menu-group` (and `ui-menu`) come from the menu entry.
import '../menu/define.js';
import { UiSplitButton } from './split-button.js';

export * from './split-button.js';

define('ui-split-button', UiSplitButton);

declare global {
  interface HTMLElementTagNameMap {
    'ui-split-button': UiSplitButton;
  }
}
