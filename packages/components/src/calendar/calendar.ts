import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import { compareDates, parseISODate, toISODate, today, type PlainDate } from '@heliumui/core/date';
import { HasSlotController } from '@heliumui/core/has-slot';
import { LocalizeController } from '@heliumui/core/localize';

import { CalendarView, calendarKeyboard } from './calendar-view.js';
import viewStyles from './calendar-view.styles.js';
import styles from './calendar.styles.js';

export { calendarKeyboard };

/** `detail` of `ui-change`. */
export interface CalendarChangeDetail {
  /** The picked day, as an ISO 8601 date (`2026-11-26`). */
  value: string;
}

/**
 * A month grid for picking one day, with previous and next month buttons. Dates are ISO 8601
 * strings; month and weekday names, digits and the first day of the week follow the locale.
 * For a form field with typed entry, use `ui-date-picker`.
 *
 * @tag ui-calendar
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr full
 * @keyboard calendarKeyboard
 * @reserve display: inline-block; min-block-size: 18rem
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @csspart label - The label above the grid. Not rendered when there is none.
 * @csspart header - The row with the month title and the previous and next month buttons.
 * @csspart body - The day grid (role `grid`).
 * @cssprop --ui-calendar-day-size - Size of a day cell, at least 24px. Defaults to `--ui-control-height-sm`.
 * @cssprop --ui-calendar-day-radius - Corner radius of a day. Defaults to `--ui-radius-control`.
 * @cssprop --ui-calendar-selected-bg - Background of the selected day (text uses `--ui-color-action-primary-fg`). Defaults to `--ui-color-action-primary-bg`.
 * @cssprop --ui-calendar-range-bg - Background of days inside a range (text uses `--ui-color-selection-fg`). Defaults to `--ui-color-selection-bg`.
 * @fires {CustomEvent<CalendarChangeDetail>} ui-change - The user picked a different day (click, Enter or Space). Cancelable: `preventDefault()` keeps the current value. Not fired when `value` is set from code.
 */
export class UiCalendar extends UiElement {
  static override styles = [UiElement.baseStyles, viewStyles, styles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    value: { reflect: true, useDefault: true },
    min: { reflect: true },
    max: { reflect: true },
    firstDayOfWeek: { type: Number, attribute: 'first-day-of-week', reflect: true },
    isDateDisabled: { attribute: false },
    label: { reflect: true, useDefault: true },
    disabled: { type: Boolean, reflect: true, useDefault: true },
    readonly: { type: Boolean, reflect: true, useDefault: true },
  };

  /** The selected day as an ISO 8601 date (`2026-11-26`), or empty. Setting it from code fires no event. */
  value = '';

  /** The earliest day the user can pick and the keys can reach, as an ISO 8601 date. */
  min?: string;

  /** The latest day the user can pick and the keys can reach, as an ISO 8601 date. */
  max?: string;

  /** First day of the week, `0` (Sunday) to `6` (Saturday). Defaults to the locale's (Monday where the browser does not say). */
  firstDayOfWeek?: number;

  /**
   * Returns `true` for days the user cannot pick, for example weekends or holidays. Called with
   * an ISO 8601 date. Such days can still be focused and are announced as unavailable.
   */
  isDateDisabled?: (date: string) => boolean;

  /** Accessible name of the calendar, shown above it. The month title names each grid. */
  label = '';

  /** Nothing can be focused or picked. */
  disabled = false;

  /** Days can be focused but not picked. */
  readonly = false;

  readonly #slots = new HasSlotController(this, ['label']);
  readonly #localize = new LocalizeController(this);
  readonly #view = new CalendarView(this, {
    localize: this.#localize,
    firstDay: () => this.firstDayOfWeek,
    min: () => parseISODate(this.min),
    max: () => parseISODate(this.max),
    unavailable: (date) => !!this.isDateDisabled?.(toISODate(date)),
    disabled: () => this.disabled,
    marks: (date) => ({ selected: !!this.#value && compareDates(date, this.#value) === 0 }),
    pick: (date) => this.#pick(date),
  });

  get #value(): PlainDate | undefined {
    return parseISODate(this.value);
  }

  /** Focuses the tabbable day (after the next update). */
  override focus(): void {
    if (!this.disabled) this.#view.focus();
  }

  #pick(date: PlainDate) {
    const value = toISODate(date);
    if (this.readonly || value === this.value) return;
    const event = this.emit<CalendarChangeDetail>('ui-change', { value }, { cancelable: true });
    if (!event.defaultPrevented) this.value = value;
  }

  protected override willUpdate(changed: PropertyValues): void {
    // The selected day (else today) is where the grid opens and where focus goes.
    if (changed.has('value') || changed.has('min') || changed.has('max')) {
      this.#view.goTo(this.#value ?? today());
    }
  }

  override render() {
    const hasLabel = !!this.label || this.#slots.has('label');
    return html`<div
      class="months"
      role=${hasLabel ? 'group' : nothing}
      aria-labelledby=${hasLabel ? 'label' : nothing}
    >
      <div part="label" id="label" ?hidden=${!hasLabel}>
        <slot name="label">${this.label}</slot>
      </div>
      ${this.#view.render()}
    </div>`;
  }
}
