import { define } from '@heliumui/core/define';
import { UiSideNav } from './side-nav.js';
import { UiSideNavGroup } from './side-nav-group.js';
import { UiSideNavItem } from './side-nav-item.js';

export * from './side-nav.js';
export * from './side-nav-group.js';
export * from './side-nav-item.js';

define('ui-side-nav', UiSideNav);
define('ui-side-nav-group', UiSideNavGroup);
define('ui-side-nav-item', UiSideNavItem);

declare global {
  interface HTMLElementTagNameMap {
    'ui-side-nav': UiSideNav;
    'ui-side-nav-group': UiSideNavGroup;
    'ui-side-nav-item': UiSideNavItem;
  }
}
