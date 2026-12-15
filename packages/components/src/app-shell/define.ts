import { define } from '@heliumui/core/define';
import { UiAppShell } from './app-shell.js';

export * from './app-shell.js';

define('ui-app-shell', UiAppShell);

declare global {
  interface HTMLElementTagNameMap {
    'ui-app-shell': UiAppShell;
  }
}
