import { define } from '@heliumui/core/define';
import { UiTab } from './tab.js';
import { UiTabPanel } from './tab-panel.js';
import { UiTabs } from './tabs.js';

export * from './tab.js';
export * from './tab-panel.js';
export * from './tabs.js';

// Tabs and panels first, so they are upgraded when the tabs element first syncs.
define('ui-tab', UiTab);
define('ui-tab-panel', UiTabPanel);
define('ui-tabs', UiTabs);

declare global {
  interface HTMLElementTagNameMap {
    'ui-tabs': UiTabs;
    'ui-tab': UiTab;
    'ui-tab-panel': UiTabPanel;
  }
}
