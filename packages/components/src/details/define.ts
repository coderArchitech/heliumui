import { define } from '@heliumui/core/define';
import { UiDetails } from './details.js';

export * from './details.js';

define('ui-details', UiDetails);

declare global {
  interface HTMLElementTagNameMap {
    'ui-details': UiDetails;
  }
}
