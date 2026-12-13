import { define } from '@heliumui/core/define';
import { UiEmptyState } from './empty-state.js';

export * from './empty-state.js';

define('ui-empty-state', UiEmptyState);

declare global {
  interface HTMLElementTagNameMap {
    'ui-empty-state': UiEmptyState;
  }
}
