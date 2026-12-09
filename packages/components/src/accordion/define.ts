import { define } from '@heliumui/core/define';
import { UiAccordion } from './accordion.js';
// The accordion's items: `@heliumui/ui/accordion` also defines `ui-details`.
import '../details/define.js';

export * from './accordion.js';

define('ui-accordion', UiAccordion);

declare global {
  interface HTMLElementTagNameMap {
    'ui-accordion': UiAccordion;
  }
}
