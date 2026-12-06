import { define } from '@heliumui/core/define';
import { UiSpinner } from './spinner.js';

export * from './spinner.js';

define('ui-spinner', UiSpinner);

declare global {
  interface HTMLElementTagNameMap {
    'ui-spinner': UiSpinner;
  }
}
