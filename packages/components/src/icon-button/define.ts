import { define } from '@heliumui/core/define';
import { UiIconButton } from './icon-button.js';

export * from './icon-button.js';

define('ui-icon-button', UiIconButton);

declare global {
  interface HTMLElementTagNameMap {
    'ui-icon-button': UiIconButton;
  }
}
