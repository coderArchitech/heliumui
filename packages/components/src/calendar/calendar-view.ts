/**
 * The month grid shared by `ui-calendar`, `ui-date-picker` and `ui-date-range-picker`: a
 * controller that owns the focused day and the visible months, renders them as APG date
 * grids, and handles their keys. Components render it inside their own shadow root, so no
 * element nests another custom element (TDD §8, §13) and every ID stays in one tree (TDD §12).
 *
 * @module
 */
import { html, nothing, type ReactiveController, type ReactiveControllerHost } from 'lit';
import type { KeyboardMap } from '@heliumui/core';
import {
  addDays,
  addMonths,
  clampDate,
  compareDates,
  firstDayOfWeek,
  startOfWeek,
  toISODate,
  today,
  type PlainDate,
  type Weekday,
} from '@heliumui/core/date';
import type { LocalizeController } from '@heliumui/core/localize';

/**
 * Keyboard support in the day grid (APG date picker dialog grid). ArrowLeft and ArrowRight
 * swap in RTL. Keys never move outside `min` and `max`.
 */
export const calendarKeyboard = [
  { keys: ['ArrowRight'], action: 'Focus the next day (the previous day in RTL)' },
  { keys: ['ArrowLeft'], action: 'Focus the previous day (the next day in RTL)' },
  { keys: ['ArrowDown'], action: 'Focus the same day next week' },
  { keys: ['ArrowUp'], action: 'Focus the same day last week' },
  { keys: ['Home'], action: 'Focus the first day of the week' },
  { keys: ['End'], action: 'Focus the last day of the week' },
  { keys: ['PageDown'], action: 'Focus the same day next month' },
  { keys: ['PageUp'], action: 'Focus the same day last month' },
  { keys: ['Shift+PageDown'], action: 'Focus the same day next year' },
  { keys: ['Shift+PageUp'], action: 'Focus the same day last year' },
  { keys: ['Enter', ' '], action: 'Select the focused day' },
] as const satisfies KeyboardMap;

/** How a day is marked as chosen. */
export interface DayMarks {
  /** Chosen: `aria-selected="true"` and filled. */
  selected?: boolean;
  /** First day of a range. */
  start?: boolean;
  /** Last day of a range. */
  end?: boolean;
  /** Inside a chosen range (selection colours rather than the filled start and end). */
  range?: boolean;
  /** Inside the range being chosen, before the user picks its end. */
  preview?: boolean;
}

/** Options for {@link CalendarView}. */
export interface CalendarViewOptions {
  /** The host's localiser: language, direction and formatters. */
  localize: LocalizeController;
  /** Months shown side by side. Default 1. */
  months?: number;
  /** The `first-day-of-week` override, else the locale's. */
  firstDay?: () => number | undefined;
  /** Earliest and latest days the keys reach and the user can pick. */
  min?: () => PlainDate | undefined;
  max?: () => PlainDate | undefined;
  /** Days that cannot be picked (they can still be focused, as APG allows). */
  unavailable?: (date: PlainDate) => boolean;
  /** Whether the whole grid is disabled: nothing is focusable or pickable. */
  disabled?: () => boolean;
  /** How each day is marked. */
  marks: (date: PlainDate) => DayMarks;
  /** The user picked an available day (click, Enter or Space). */
  pick: (date: PlainDate) => void;
  /** The pointer or the keyboard moved to a day (range preview). */
  hover?: (date: PlainDate | undefined) => void;
}

const DAY_FORMAT = { day: 'numeric' } as const;
const FULL_FORMAT = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } as const;

/** The day a pointer or key event came from, read from its cell's `data-date`. */
const dateOf = (event: Event): PlainDate | undefined => {
  const cell = (event.composedPath()[0] as Element).closest?.('[data-date]');
  const [year, month, day] = (cell?.getAttribute('data-date') ?? '').split('-').map(Number);
  return cell ? { year: year!, month: month!, day: day! } : undefined;
};

/**
 * Renders one or more months as APG date grids (`<table role="grid">`, one tabbable day,
 * `aria-selected`, `aria-current="date"` on today, the full date as each day's name) with
 * previous and next month buttons, and moves the focused day from the keyboard.
 *
 * Focus moves into the grid only after a key press in it or {@link CalendarView.focus}, never
 * on a plain re-render, so a text field or another control keeps focus (TDD §20).
 */
export class CalendarView implements ReactiveController {
  readonly #host: ReactiveControllerHost & HTMLElement;
  readonly #o: CalendarViewOptions;
  /** The tabbable day. */
  #active: PlainDate = today();
  /** The first visible month (its first day). */
  #month: PlainDate = { ...this.#active, day: 1 };
  /** Move focus to the active day after the next update. */
  #focus = false;

  /**
   * @param host - The component that renders the grid.
   * @param options - Localiser, limits, marks and callbacks.
   */
  constructor(host: ReactiveControllerHost & HTMLElement, options: CalendarViewOptions) {
    this.#host = host;
    this.#o = options;
    host.addController(this);
  }

  /** The tabbable (focused) day. */
  get active(): PlainDate {
    return this.#active;
  }

  /**
   * Makes `date` the tabbable day (limited to `min` and `max`) and shows its month.
   *
   * @param date - The day.
   * @param focus - Also move focus to it after the update.
   */
  goTo(date: PlainDate, focus = false): void {
    const d = clampDate(date, this.#o.min?.(), this.#o.max?.());
    const months = this.#o.months ?? 1;
    const first = { ...d, day: 1 };
    if (compareDates(first, this.#month) < 0) this.#month = first;
    else if (compareDates(first, addMonths(this.#month, months - 1)) > 0) {
      this.#month = addMonths(first, 1 - months);
    }
    this.#active = d;
    this.#focus ||= focus;
    this.#host.requestUpdate();
    if (focus) {
      // The keyboard took over: the next pointer move previews again, even on the same day.
      this.#pointerDay = undefined;
      this.#o.hover?.(d);
    }
  }

  /** Moves focus to the tabbable day after the next update. */
  focus(): void {
    this.goTo(this.#active, true);
  }

  hostUpdated(): void {
    if (!this.#focus) return;
    this.#focus = false;
    this.#host.shadowRoot?.querySelector<HTMLElement>('td[tabindex="0"]')?.focus();
  }

  #onKeydown = (event: KeyboardEvent) => {
    const date = dateOf(event);
    if (!date || event.altKey || event.ctrlKey || event.metaKey) return;
    const back = this.#o.localize.dir === 'rtl' ? 1 : -1;
    const shift = event.shiftKey ? 12 : 1;
    const first = startOfWeek(date, this.#firstDay);
    const target = {
      ArrowRight: addDays(date, -back),
      ArrowLeft: addDays(date, back),
      ArrowDown: addDays(date, 7),
      ArrowUp: addDays(date, -7),
      Home: first,
      End: addDays(first, 6),
      PageDown: addMonths(date, shift),
      PageUp: addMonths(date, -shift),
    }[event.key];
    if (target) this.goTo(target, true);
    else if (event.key === 'Enter' || event.key === ' ') this.#pick(date);
    else return;
    event.preventDefault();
  };

  #pick(date: PlainDate) {
    if (!this.#isUnavailable(date) && !this.#o.disabled?.()) {
      this.#active = date;
      this.#o.pick(date);
    }
  }

  #onClick = (event: MouseEvent) => {
    const date = dateOf(event);
    if (date) this.#pick(date);
  };

  /** The day the pointer last moved over, so moves within one day do not re-render. */
  #pointerDay?: string;

  // pointermove, not pointerover: browsers (Firefox) fire pointerover when the days
  // re-render under a pointer that has not moved, which would override the keyboard.
  #onPointer = (event: PointerEvent) => {
    const date = dateOf(event);
    const day = date && `${date.year}-${date.month}-${date.day}`;
    if (day === this.#pointerDay) return;
    this.#pointerDay = day;
    this.#o.hover?.(date);
  };

  /** Steps the visible months (the previous and next buttons); focus stays on the button. */
  #step(months: number) {
    this.#month = addMonths(this.#month, months);
    this.goTo(addMonths(this.#active, months));
  }

  get #firstDay(): Weekday {
    const day = this.#o.firstDay?.();
    return (
      day != null && day >= 0 && day <= 6 ? day : firstDayOfWeek(this.#o.localize.lang)
    ) as Weekday;
  }

  #isUnavailable(date: PlainDate) {
    const min = this.#o.min?.();
    const max = this.#o.max?.();
    return (
      (!!min && compareDates(date, min) < 0) ||
      (!!max && compareDates(date, max) > 0) ||
      !!this.#o.unavailable?.(date)
    );
  }

  /** The navigation button for `step` (-1 previous, 1 next). */
  #nav(step: number) {
    const { localize } = this.#o;
    const min = this.#o.min?.();
    const max = this.#o.max?.();
    const months = this.#o.months ?? 1;
    // Disabled when the whole month it would show is out of range.
    const edge = addMonths(this.#month, step < 0 ? -1 : months);
    const limit = step < 0 ? min : max;
    const out = !!limit && compareDates(edge, { ...limit, day: 1 }) * step > 0;
    return html`<button
      type="button"
      class="nav"
      aria-label=${localize.term(step < 0 ? 'previousMonth' : 'nextMonth')}
      ?disabled=${out || this.#o.disabled?.()}
      @click=${() => this.#step(step)}
    >
      <svg
        aria-hidden="true"
        width="1em"
        height="1em"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d=${step < 0 ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
      </svg>
    </button>`;
  }

  /** The visible months, each a title row and a grid. */
  render() {
    const { localize } = this.#o;
    const months = this.#o.months ?? 1;
    const disabled = this.#o.disabled?.();
    const now = toISODate(today());
    const active = toISODate(this.#active);
    const first = this.#firstDay;
    const weekStart = startOfWeek(this.#month, first);
    const days = Array.from({ length: 7 }, (_, i) => toISODate(addDays(weekStart, i)));
    return Array.from({ length: months }, (_, m) => {
      const month = addMonths(this.#month, m);
      const start = startOfWeek(month, first);
      const title = `title-${m}`;
      return html`<div class="month">
        <div part="header">
          ${m === 0 ? this.#nav(-1) : nothing}
          <div class="title" id=${title} aria-live="polite">
            ${localize.date(toISODate(month), { month: 'long', year: 'numeric' })}
          </div>
          ${m === months - 1 ? this.#nav(1) : nothing}
        </div>
        <table
          part="body"
          role="grid"
          aria-labelledby=${title}
          aria-disabled=${disabled ? 'true' : nothing}
          @keydown=${this.#onKeydown}
          @click=${this.#onClick}
          @pointermove=${this.#onPointer}
        >
          <thead>
            <tr>
              ${days.map(
                (d) =>
                  html`<th scope="col" abbr=${localize.date(d, { weekday: 'long' })}>
                    ${localize.date(d, { weekday: 'short' })}
                  </th>`,
              )}
            </tr>
          </thead>
          <tbody>
            ${Array.from(
              { length: 6 },
              (_, w) =>
                html`<tr>
                  ${Array.from({ length: 7 }, (_, i) => {
                    const date = addDays(start, w * 7 + i);
                    if (date.month !== month.month) return html`<td></td>`;
                    const iso = toISODate(date);
                    const marks = this.#o.marks(date);
                    return html`<td
                      data-date=${iso}
                      tabindex=${iso === active && !disabled ? 0 : -1}
                      aria-label=${localize.date(iso, FULL_FORMAT)}
                      aria-selected=${marks.selected ? 'true' : nothing}
                      aria-disabled=${this.#isUnavailable(date) ? 'true' : nothing}
                      aria-current=${iso === now ? 'date' : nothing}
                      ?data-start=${marks.start}
                      ?data-end=${marks.end}
                      ?data-range=${marks.range}
                      ?data-preview=${marks.preview}
                    >
                      ${localize.date(iso, DAY_FORMAT)}
                    </td>`;
                  })}
                </tr>`,
            )}
          </tbody>
        </table>
      </div>`;
    });
  }
}
