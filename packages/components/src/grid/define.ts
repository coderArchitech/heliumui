import { define } from '@heliumui/core/define';
import { UiGrid } from './grid.js';

export * from './grid.js';

define('ui-grid', UiGrid);

declare global {
  interface HTMLElementTagNameMap {
    'ui-grid': UiGrid;
  }
}
