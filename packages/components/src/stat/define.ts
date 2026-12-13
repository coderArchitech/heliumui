import { define } from '@heliumui/core/define';
import { UiStat } from './stat.js';

export * from './stat.js';

define('ui-stat', UiStat);

declare global {
  interface HTMLElementTagNameMap {
    'ui-stat': UiStat;
  }
}
