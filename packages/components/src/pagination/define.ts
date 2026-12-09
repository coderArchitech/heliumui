import { define } from '@heliumui/core/define';
import { UiPagination } from './pagination.js';

export * from './pagination.js';

define('ui-pagination', UiPagination);

declare global {
  interface HTMLElementTagNameMap {
    'ui-pagination': UiPagination;
  }
}
