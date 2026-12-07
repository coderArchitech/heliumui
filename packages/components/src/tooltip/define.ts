import { define } from '@heliumui/core/define';
import { UiTooltip } from './tooltip.js';

export * from './tooltip.js';

define('ui-tooltip', UiTooltip);

declare global {
  interface HTMLElementTagNameMap {
    'ui-tooltip': UiTooltip;
  }
}
