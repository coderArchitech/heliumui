import { define } from '@heliumui/core/define';
import { UiPopover } from './popover.js';

export * from './popover.js';

define('ui-popover', UiPopover);

declare global {
  interface HTMLElementTagNameMap {
    'ui-popover': UiPopover;
  }
}
