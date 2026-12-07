import { define } from '@heliumui/core/define';
import { UiTag } from './tag.js';

export * from './tag.js';

define('ui-tag', UiTag);

declare global {
  interface HTMLElementTagNameMap {
    'ui-tag': UiTag;
  }
}
