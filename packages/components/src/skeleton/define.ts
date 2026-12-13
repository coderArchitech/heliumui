import { define } from '@heliumui/core/define';
import { UiSkeleton } from './skeleton.js';

export * from './skeleton.js';

define('ui-skeleton', UiSkeleton);

declare global {
  interface HTMLElementTagNameMap {
    'ui-skeleton': UiSkeleton;
  }
}
