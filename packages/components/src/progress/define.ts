import { define } from '@heliumui/core/define';
import { UiProgress } from './progress.js';

export * from './progress.js';

define('ui-progress', UiProgress);

declare global {
  interface HTMLElementTagNameMap {
    'ui-progress': UiProgress;
  }
}
