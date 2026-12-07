import { define } from '@heliumui/core/define';
import { UiMenu } from './menu.js';
import { UiMenuGroup } from './menu-group.js';
import { UiMenuItem } from './menu-item.js';

export * from './menu.js';
export * from './menu-group.js';
export * from './menu-item.js';

define('ui-menu', UiMenu);
define('ui-menu-group', UiMenuGroup);
define('ui-menu-item', UiMenuItem);

declare global {
  interface HTMLElementTagNameMap {
    'ui-menu': UiMenu;
    'ui-menu-group': UiMenuGroup;
    'ui-menu-item': UiMenuItem;
  }
}
