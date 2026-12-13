import { define } from '@heliumui/core/define';
import { UiAvatar } from './avatar.js';

export * from './avatar.js';

define('ui-avatar', UiAvatar);

declare global {
  interface HTMLElementTagNameMap {
    'ui-avatar': UiAvatar;
  }
}
