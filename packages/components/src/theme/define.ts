import { define } from '@heliumui/core/define';
import { UiTheme } from './theme.js';

export * from './theme.js';

define('ui-theme', UiTheme);

declare global {
  interface HTMLElementTagNameMap {
    'ui-theme': UiTheme;
  }
}
