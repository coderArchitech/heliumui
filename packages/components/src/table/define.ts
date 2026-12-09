import { define } from '@heliumui/core/define';
import { UiTable } from './table.js';

export * from './table.js';

define('ui-table', UiTable);

declare global {
  interface HTMLElementTagNameMap {
    'ui-table': UiTable;
  }
}
