import { define } from '@heliumui/core/define';
import { UiSegment } from './segment.js';
import { UiSegmentedControl } from './segmented-control.js';

export * from './segment.js';
export * from './segmented-control.js';

define('ui-segmented-control', UiSegmentedControl);
define('ui-segment', UiSegment);

declare global {
  interface HTMLElementTagNameMap {
    'ui-segmented-control': UiSegmentedControl;
    'ui-segment': UiSegment;
  }
}
