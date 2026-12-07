import { define } from '@heliumui/core/define';
import { UiLink } from './link.js';

export * from './link.js';

define('ui-link', UiLink);

declare global {
  interface HTMLElementTagNameMap {
    'ui-link': UiLink;
  }
}
