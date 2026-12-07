import { define } from '@heliumui/core/define';
import { UiBadge } from './badge.js';

export * from './badge.js';

define('ui-badge', UiBadge);

declare global {
  interface HTMLElementTagNameMap {
    'ui-badge': UiBadge;
  }
}
