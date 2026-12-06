import { define } from '@heliumui/core/define';
import { UiCard } from './card.js';

export * from './card.js';

define('ui-card', UiCard);

declare global {
  interface HTMLElementTagNameMap {
    'ui-card': UiCard;
  }
}
