import { define } from '@heliumui/core/define';
import { UiAvatarGroup } from './avatar-group.js';

export * from './avatar-group.js';

define('ui-avatar-group', UiAvatarGroup);

declare global {
  interface HTMLElementTagNameMap {
    'ui-avatar-group': UiAvatarGroup;
  }
}
