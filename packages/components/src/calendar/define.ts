import { define } from '@heliumui/core/define';

import { UiCalendar } from './calendar.js';

export * from './calendar.js';

define('ui-calendar', UiCalendar);

declare global {
  interface HTMLElementTagNameMap {
    'ui-calendar': UiCalendar;
  }
}
