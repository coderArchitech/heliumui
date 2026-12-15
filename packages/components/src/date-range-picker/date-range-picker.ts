import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import {
  compareDates,
  parseDateRange,
  parseISODate,
  toISODate,
  type PlainDate,
} from '@heliumui/core/date';
import type { FormValue } from '@heliumui/core/form-associated';

import { CalendarView } from '../calendar/calendar-view.js';
import viewStyles from '../calendar/calendar-view.styles.js';
import { DateField, datePattern, type DateFieldSize } from '../date-picker/date-field.js';
import fieldStyles from '../date-picker/date-field.styles.js';
import styles from './date-range-picker.styles.js';

export type DateRangePickerSize = DateFieldSize;

/** A ready-made range shown next to the calendar, for example "Last 7 days". Presets are data. */
export interface DateRangePreset {
  /** The button text. */
  label: string;
  /** First day, as an ISO 8601 date. */
  start: string;
  /** Last day, as an ISO 8601 date. */
  end: string;
}

/**
 * Keyboard support. In the field, typing works without opening the calendar; in the calendar,
 * the APG date grid keys apply (ArrowLeft and ArrowRight swap in RTL) across both months.
 */
export const dateRangePickerKeyboard = [
  { keys: ['Enter'], action: 'Field: read the typed range' },
  {
    keys: ['ArrowDown'],
    action: 'Field: open the calendar on the first day of the range, else today',
  },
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
  {
    keys: ['Enter', ' '],
    action:
      'Calendar: the first press starts the range, the second ends it, closes and returns focus',
  },
  {
    keys: ['Escape'],
    action:
      'Calendar: clear a started range; otherwise close without changing the value and return focus',
  },
] as const satisfies KeyboardMap;

/** The two days of an ISO interval value, or `undefined` when it is empty or not a range. */
const daysOf = (value: string): [PlainDate, PlainDate] | undefined => {
  const [a, b] = value.split('/').map(parseISODate);
  return a && b ? [a, b] : undefined;
};

/** `a` and `b` as an ISO interval, earlier day first. */
const interval = (a: PlainDate, b: PlainDate) =>
  (compareDates(a, b) > 0 ? [b, a] : [a, b]).map(toISODate).join('/');

/**
 * A date range field: type two dates in the locale's order (`11/26/2026 – 12/3/2026`) or pick
 * them in a two-month calendar, or choose a preset. The value is an ISO 8601 interval
 * (`2026-11-26/2026-12-03`); a form receives the two days as `<name>-start` and `<name>-end`.
 *
 * @tag ui-date-range-picker
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size complex
 * @ssr shell
 * @model value change
 * @keyboard dateRangePickerKeyboard
 * @reserve display: block; min-block-size: calc(var(--ui-control-height-md) + 1.5rem)
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot hint - Help text under the field. Use the `hint` attribute for plain text.
 * @csspart label - The `<label>`.
 * @csspart field - The box around the text input and the calendar button.
 * @csspart control - The native text `<input>`.
 * @csspart icon - The calendar glyph in the button that opens the calendar.
 * @csspart panel - The calendar popover (role `dialog`), in the top layer.
 * @csspart presets - The group of preset buttons. Not rendered without presets.
 * @csspart preset - A preset button.
 * @csspart header - A month title row, with the previous or next month button.
 * @csspart body - A month's day grid (role `grid`).
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart error - The validation message, a polite live region.
 * @cssprop --ui-date-picker-radius - Corner radius of the field. Defaults to `--ui-radius-control`.
 * @cssprop --ui-date-picker-height - Minimum block size of the field. Defaults to the size's `--ui-control-height-*`.
 * @cssprop --ui-date-picker-bg - Field background. Defaults to `--ui-color-control-bg`.
 * @cssprop --ui-date-picker-border-color - Field border colour. Defaults to `--ui-color-border-default`.
 * @cssprop --ui-calendar-day-size - Size of a day cell in the calendar, at least 24px. Defaults to `--ui-control-height-sm`.
 * @cssprop --ui-calendar-selected-bg - Background of the first and last days. Defaults to `--ui-color-action-primary-bg`.
 * @cssprop --ui-calendar-range-bg - Background of the days between them and of the hover preview. Defaults to `--ui-color-selection-bg`.
 * @cssstate open - The calendar is open.
 * @cssstate user-invalid - The value is invalid (required and empty, not a range, out of range or unavailable) and the user has left the field or tried to submit.
 * @event input - Fires when the user changes the value: a typed range is read (Enter or leaving the field), the second day is picked or a preset is chosen. Not fired when `value` is set from code.
 * @event change - Fires with `input`, when the user commits a different value. Not fired when `value` is set from code.
 * @fires ui-open - The user opened the calendar.
 * @fires ui-close - The calendar closed after a user action. `detail.source` is `select` (a range or preset was chosen), `trigger` (the button again), `blur` (focus left the field) or `light-dismiss` (Escape or a click outside). Cancelable, except for `light-dismiss`.
 */
export class UiDateRangePicker extends DateField {
  static override styles = [UiElement.baseStyles, viewStyles, fieldStyles, styles];

  static override properties: PropertyDeclarations = {
    presets: { attribute: false },
  };

  /** Ready-made ranges shown as buttons next to the calendar. Choosing one commits it and closes. */
  presets: DateRangePreset[] = [];

  /** The hidden native date inputs for the first and last day, whose validity the element mirrors. */
  protected override validationTarget: HTMLInputElement | null = null;

  /** The first day picked in the calendar, while the user has not picked the last. */
  #anchor?: PlainDate;

  /** The day under the pointer or keyboard focus, for the preview of a started range. */
  #hover?: PlainDate;

  protected readonly view = new CalendarView(this, {
    localize: this.localize,
    months: 2,
    firstDay: () => this.firstDayOfWeek,
    min: () => this.minDate,
    max: () => this.maxDate,
    unavailable: this.unavailable,
    marks: (date) => {
      const days = this.#anchor ? undefined : daysOf(this.value);
      if (days) {
        const start = compareDates(date, days[0]) === 0;
        const end = compareDates(date, days[1]) === 0;
        const inside = compareDates(date, days[0]) >= 0 && compareDates(date, days[1]) <= 0;
        return { selected: inside, start, end, range: inside && !start && !end };
      }
      const anchor = this.#anchor;
      if (!anchor) return {};
      const hover = this.#hover ?? anchor;
      const [a, b] = compareDates(anchor, hover) > 0 ? [hover, anchor] : [anchor, hover];
      const start = compareDates(date, anchor) === 0;
      const preview = compareDates(date, a) >= 0 && compareDates(date, b) <= 0;
      return { selected: start, start, preview: preview && !start };
    },
    pick: (date) => {
      if (!this.#anchor) {
        this.#anchor = this.#hover = date;
        return this.requestUpdate();
      }
      const value = interval(this.#anchor, date);
      this.#anchor = undefined;
      this.badInput = false;
      this.commit(value);
      this.overlay.requestClose('select');
    },
    hover: (date) => {
      if (!this.#anchor || !date) return;
      this.#hover = date;
      this.requestUpdate();
    },
  });

  /** The first day of the range, as an ISO 8601 date, or `''`. */
  get start(): string {
    const [start, end] = this.value.split('/');
    return end ? start! : '';
  }

  /** The last day of the range, as an ISO 8601 date, or `''`. */
  get end(): string {
    return this.value.split('/')[1] ?? '';
  }

  protected get startDay(): PlainDate | undefined {
    return daysOf(this.value)?.[0];
  }

  protected textOf(value: string): string {
    const days = daysOf(value);
    return days ? days.map((d) => this.format(d)).join(' – ') : value;
  }

  protected read(text: string): string | undefined {
    if (!text.trim()) return '';
    const days = parseDateRange(text, this.localize.lang);
    return days && interval(...days);
  }

  protected override pattern(): string {
    const pattern = datePattern(this.localize.lang);
    return `${pattern} – ${pattern}`;
  }

  /** @internal */
  protected override formValue(): FormValue {
    if (!this.name) return null;
    const data = new FormData();
    data.append(`${this.name}-start`, this.start);
    data.append(`${this.name}-end`, this.end);
    return data;
  }

  /** @internal */
  protected override formState(): FormValue {
    return JSON.stringify([this.start, this.end]);
  }

  /** @internal */
  override formStateRestoreCallback(state: FormValue): void {
    if (typeof state !== 'string') return;
    const [start, end] = JSON.parse(state) as string[];
    this.value = start && end ? `${start}/${end}` : '';
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    // A started range does not survive closing the calendar or a new value.
    if (!this.open || changed.has('value')) this.#anchor = undefined;
  }

  protected override firstUpdated(): void {
    this.validationTarget = this.renderRoot.querySelector('input[type="date"]');
  }

  protected override updated(changed: PropertyValues): void {
    // `required`, `min` and `max` are the hidden inputs' native checks; the element mirrors the
    // first input that fails. Unreadable text and unavailable end days are custom errors.
    const inputs = this.renderRoot.querySelectorAll<HTMLInputElement>('input[type="date"]');
    const days = daysOf(this.value);
    inputs[0]?.setCustomValidity(
      this.badInput
        ? this.localize.term('invalidDate')
        : days?.some(this.unavailable)
          ? this.localize.term('dateUnavailable')
          : '',
    );
    this.validationTarget = [...inputs].find((input) => !input.validity.valid) ?? inputs[0]!;
    // The entry names come from `name`, which a framework may set after the first update.
    if (changed.has('name')) this.updateFormValue();
    super.updated(changed);
  }

  /** Escape while a range is started clears it and keeps the calendar open. */
  #onPanelKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !this.#anchor) return;
    event.preventDefault();
    this.#anchor = this.#hover = undefined;
    this.requestUpdate();
  };

  #choose(preset: DateRangePreset) {
    const start = parseISODate(preset.start);
    const end = parseISODate(preset.end);
    if (!start || !end) return;
    this.badInput = false;
    this.commit(interval(start, end));
    this.overlay.requestClose('select');
  }

  protected override renderPanel(): unknown {
    return html`<div class="layout" @keydown=${this.#onPanelKeydown}>
      ${
        this.presets.length
          ? html`<div part="presets" role="group" aria-label=${this.localize.term('presets')}>
              ${this.presets.map(
                (preset) =>
                  html`<button
                    part="preset"
                    type="button"
                    aria-pressed=${this.value === `${preset.start}/${preset.end}` ? 'true' : 'false'}
                    @click=${() => this.#choose(preset)}
                  >
                    ${preset.label}
                  </button>`,
              )}
            </div>`
          : nothing
      }
      ${super.renderPanel()}
    </div>`;
  }

  protected renderValidation() {
    const days = daysOf(this.value);
    return [0, 1].map(
      (i) =>
        html`<input
          type="date"
          hidden
          aria-hidden="true"
          tabindex="-1"
          .value=${days ? toISODate(days[i]!) : ''}
          min=${this.min ?? ''}
          max=${this.max ?? ''}
          ?required=${this.required}
        />`,
    );
  }
}
