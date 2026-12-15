import { define } from '@heliumui/core/define';
import { UiList } from './list.js';

export * from './list.js';

define('ui-list', UiList);

declare global {
  interface HTMLElementTagNameMap {
    'ui-list': UiList;
  }
}
