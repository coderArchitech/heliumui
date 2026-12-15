import { define } from '@heliumui/core/define';
import { UiTree } from './tree.js';
import { UiTreeItem } from './tree-item.js';

export * from './tree.js';
export * from './tree-item.js';

define('ui-tree', UiTree);
define('ui-tree-item', UiTreeItem);

declare global {
  interface HTMLElementTagNameMap {
    'ui-tree': UiTree;
    'ui-tree-item': UiTreeItem;
  }
}
