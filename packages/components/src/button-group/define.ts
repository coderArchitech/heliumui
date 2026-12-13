import { define } from '@heliumui/core/define';
import { UiButtonGroup } from './button-group.js';

export * from './button-group.js';

define('ui-button-group', UiButtonGroup);

declare global {
  interface HTMLElementTagNameMap {
    'ui-button-group': UiButtonGroup;
  }
}
