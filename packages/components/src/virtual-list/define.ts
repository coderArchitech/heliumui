import { define } from '@heliumui/core/define';
import { UiVirtualList } from './virtual-list.js';

export * from './virtual-list.js';

define('ui-virtual-list', UiVirtualList);

declare global {
  interface HTMLElementTagNameMap {
    'ui-virtual-list': UiVirtualList;
  }
}
