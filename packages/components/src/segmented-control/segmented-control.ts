import type { PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';

import { RadioGroupBase, type RadioGroupOrientation } from '../radio-group/radio-group.js';
import radioGroupStyles from '../radio-group/radio-group.styles.js';
import { UiSegment } from './segment.js';
import styles from './segmented-control.styles.js';

// The class entry (`@heliumui/ui/segmented-control/class`) exports both classes.
export { UiSegment };

/** Control size, shared by every sized component. */
export type SegmentedControlSize = 'sm' | 'md' | 'lg';

/**
 * Keyboard support (APG radio group pattern, from `ui-radio-group`): one tab stop, arrows move
 * and check. ArrowLeft and ArrowRight swap in right-to-left text. Disabled segments are skipped.
 */
export const segmentedControlKeyboard = [
  {
    keys: ['Tab'],
    action: 'Move focus into the control (to the checked segment, else the first), then out',
  },
  { keys: ['ArrowRight'], action: 'Check the next segment (previous in RTL); wraps' },
  { keys: ['ArrowLeft'], action: 'Check the previous segment (next in RTL); wraps' },
  { keys: ['ArrowDown'], action: 'Check the next segment; wraps from the last to the first' },
  { keys: ['ArrowUp'], action: 'Check the previous segment; wraps from the first to the last' },
  { keys: ['Home'], action: 'Check the first segment' },
  { keys: ['End'], action: 'Check the last segment' },
  { keys: [' '], action: 'Check the focused segment' },
] as const satisfies KeyboardMap;

/**
 * A compact single choice of two to five `ui-segment` options shown as attached segments,
 * submitted as one value under `name`, for example a view (List / Board) or a period
 * (Day / Week / Month). Arrow keys move between the segments and check them.
 *
 * It shares `ui-radio-group`'s behaviour: the same `radiogroup` semantics, keyboard,
 * validation and form value.
 *
 * @tag ui-segmented-control
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr full
 * @model value change
 * @reserve display: block
 * @slot - The `ui-segment` elements.
 * @slot label - Rich group label. Use the `label` attribute for plain text.
 * @slot hint - Help text under the label. Use the `hint` attribute for plain text.
 * @csspart label - The group label.
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart body - The track around the segments.
 * @csspart error - The validation message, a polite live region.
 * @cssprop --ui-segmented-control-bg - Background of the track. Defaults to `--ui-color-surface-sunken`.
 * @cssprop --ui-segmented-control-radius - Corner radius of the track. Defaults to `--ui-radius-control`.
 * @cssstate user-invalid - Required with nothing checked, after the user left the control or tried to submit.
 * @event input - Fires when the user checks a segment. Not fired when `value` is set from code.
 * @event change - Fires when the user checks a segment. Not fired when `value` is set from code.
 */
export class UiSegmentedControl extends RadioGroupBase {
  static override styles = [UiElement.baseStyles, radioGroupStyles, styles];

  static override properties: PropertyDeclarations = {
    size: { reflect: true, useDefault: true },
    orientation: { reflect: true, useDefault: true },
  };

  /** Control size. */
  size: SegmentedControlSize = 'md';

  /** Segments in a row (`horizontal`, the default) or stacked at one width (`vertical`). */
  orientation: RadioGroupOrientation = 'horizontal';

  /** The segments in the control, in tree order. */
  get segments(): UiSegment[] {
    return this.radios.filter((radio): radio is UiSegment => radio instanceof UiSegment);
  }
}
