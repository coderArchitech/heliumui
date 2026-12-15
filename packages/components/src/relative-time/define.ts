import { define } from '@heliumui/core/define';
import { UiRelativeTime } from './relative-time.js';

export * from './relative-time.js';

define('ui-relative-time', UiRelativeTime);

declare global {
  interface HTMLElementTagNameMap {
    'ui-relative-time': UiRelativeTime;
  }
}
