import { define } from '@heliumui/core/define';
import { UiDataGrid } from './data-grid.js';

export * from './data-grid.js';

define('ui-data-grid', UiDataGrid);

declare global {
  interface HTMLElementTagNameMap {
    'ui-data-grid': UiDataGrid;
  }
}
