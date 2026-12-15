import { html, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import {
  compareDates,
  parseDate,
  parseISODate,
  toISODate,
  type PlainDate,
} from '@heliumui/core/date';

import { CalendarView } from '../calendar/calendar-view.js';
import viewStyles from '../calendar/calendar-view.styles.js';
import { DateField, type DateFieldSize } from './date-field.js';
import styles from './date-field.styles.js';

export type DatePickerSize = DateFieldSize;

/**
 * Keyboard support. In the field, typing works without opening the calendar; in the calendar,
 * the APG date grid keys apply (ArrowLeft and ArrowRight swap in RTL).
 */
export const datePickerKeyboard = [
  { keys: ['Enter'], action: 'Field: read the typed date' },
  { keys: ['ArrowDown'], action: 'Field: open the calendar on the chosen day, else today' },
  { keys: ['ArrowRight'], action: 'Calendar: focus the next day (the previous day in RTL)' },
  { keys: ['ArrowLeft'], action: 'Calendar: focus the previous day (the next day in RTL)' },
  { keys: ['ArrowDown'], action: 'Calendar: focus the same day next week' },
  { keys: ['ArrowUp'], action: 'Calendar: focus the same day last week' },
  { keys: ['Home'], action: 'Calendar: focus the first day of the week' },
  { keys: ['End'], action: 'Calendar: focus the last day of the week' },
  { keys: ['PageDown'], action: 'Calendar: focus the same day next month' },
  { keys: ['PageUp'], action: 'Calendar: focus the same day last month' },
  { keys: ['Shift+PageDown'], action: 'Calendar: focus the same day next year' },
  { keys: ['Shift+PageUp'], action: 'Calendar: focus the same day last year' },
  { keys: ['Enter', ' '], action: 'Calendar: choose the focused day, close and return focus' },
  { keys: ['Escape'], action: 'Calendar: close without changing the value and return focus' },
] as const satisfies KeyboardMap;

/**
 * A date field: type a date in the locale's order (`11/26/2026`, `26.11.2026`) or pick it from
 * a calendar that opens below the field. The value is an ISO 8601 date (`2026-11-26`),
 * submitted under `name`.
 *
 * @tag ui-date-picker
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size complex
 * @ssr shell
 * @model value change
 * @keyboard datePickerKeyboard
 * @reserve display: block; min-block-size: calc(var(--ui-control-height-md) + 1.5rem)
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot hint - Help text under the field. Use the `hint` attribute for plain text.
 * @csspart label - The `<label>`.
 * @csspart field - The box around the text input and the calendar button.
 * @csspart control - The native text `<input>`.
 * @csspart icon - The calendar glyph in the button that opens the calendar.
 * @csspart panel - The calendar popover (role `dialog`), in the top layer.
 * @csspart header - The month title row with the previous and next month buttons.
 * @csspart body - The day grid (role `grid`).
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart error - The validation message, a polite live region.
 * @cssprop --ui-date-picker-radius - Corner radius of the field. Defaults to `--ui-radius-control`.
 * @cssprop --ui-date-picker-height - Minimum block size of the field. Defaults to the size's `--ui-control-height-*`.
 * @cssprop --ui-date-picker-bg - Field background. Defaults to `--ui-color-control-bg`.
 * @cssprop --ui-date-picker-border-color - Field border colour. Defaults to `--ui-color-border-default`.
 * @cssprop --ui-calendar-day-size - Size of a day cell in the calendar, at least 24px. Defaults to `--ui-control-height-sm`.
 * @cssprop --ui-calendar-selected-bg - Background of the chosen day. Defaults to `--ui-color-action-primary-bg`.
 * @cssstate open - The calendar is open.
 * @cssstate user-invalid - The value is invalid (required and empty, not a date, out of range or unavailable) and the user has left the field or tried to submit.
 * @event input - Fires when the user changes the value: a typed date is read (Enter or leaving the field) or a day is picked. Not fired when `value` is set from code.
 * @event change - Fires with `input`, when the user commits a different value. Not fired when `value` is set from code.
 * @fires ui-open - The user opened the calendar.
 * @fires ui-close - The calendar closed after a user action. `detail.source` is `select` (a day was picked), `trigger` (the button again), `blur` (focus left the field) or `light-dismiss` (Escape or a click outside). Cancelable, except for `light-dismiss`.
 */
export class UiDatePicker extends DateField {
  static override styles = [UiElement.baseStyles, viewStyles, styles];

  /** The hidden native date input whose `required`, `min` and `max` validity the element mirrors. */
  protected override validationTarget: HTMLInputElement | null = null;

  protected readonly view = new CalendarView(this, {
    localize: this.localize,
    firstDay: () => this.firstDayOfWeek,
    min: () => this.minDate,
    max: () => this.maxDate,
    unavailable: this.unavailable,
    marks: (date) => {
      const value = parseISODate(this.value);
      return { selected: !!value && compareDates(date, value) === 0 };
    },
    pick: (date) => {
      this.badInput = false;
      this.commit(toISODate(date));
      this.overlay.requestClose('select');
    },
  });

  protected get startDay(): PlainDate | undefined {
    return parseISODate(this.value);
  }

  protected textOf(value: string): string {
    const date = parseISODate(value);
    return date ? this.format(date) : value;
  }

  protected read(text: string): string | undefined {
    if (!text.trim()) return '';
    const date = parseDate(text, this.localize.lang);
    return date && toISODate(date);
  }

  protected override firstUpdated(): void {
    this.validationTarget = this.renderRoot.querySelector('input[type="date"]');
  }

  protected override updated(changed: PropertyValues): void {
    // Typed text that is not a date, and dates `isDateDisabled` rejects, are custom errors on
    // the hidden input; `required`, `min` and `max` are its native checks (browser messages).
    const date = parseISODate(this.value);
    this.validationTarget?.setCustomValidity(
      this.badInput
        ? this.localize.term('invalidDate')
        : date && this.unavailable(date)
          ? this.localize.term('dateUnavailable')
          : '',
    );
    super.updated(changed);
  }

  protected renderValidation() {
    return html`<input
      type="date"
      hidden
      aria-hidden="true"
      tabindex="-1"
      .value=${this.value}
      min=${this.min ?? ''}
      max=${this.max ?? ''}
      ?required=${this.required}
    />`;
  }
}
