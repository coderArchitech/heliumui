import { define } from '@heliumui/core/define';
import { UiDescriptionList } from './description-list.js';

export * from './description-list.js';

define('ui-description-list', UiDescriptionList);

declare global {
  interface HTMLElementTagNameMap {
    'ui-description-list': UiDescriptionList;
  }
}
