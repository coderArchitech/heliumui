import { define } from '@heliumui/core/define';
import { UiFixtureBadge } from './fixture-badge.js';

export * from './fixture-badge.js';

define('ui-fixture-badge', UiFixtureBadge);

declare global {
  interface HTMLElementTagNameMap {
    'ui-fixture-badge': UiFixtureBadge;
  }
}
