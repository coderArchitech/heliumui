import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import { parseISODate, today } from '@heliumui/core/date';
import { LocalizeController } from '@heliumui/core/localize';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Unit steps: the largest unit whose threshold the distance reaches is used. */
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365.25 * DAY],
  ['month', 30.44 * DAY],
  ['week', 7 * DAY],
  ['day', DAY],
  ['hour', HOUR],
  ['minute', MINUTE],
  ['second', SECOND],
];

/**
 * The amount and unit for a distance in ms (negative: in the past), and how long until the
 * shown text can change.
 */
function relativeParts(ms: number): {
  value: number;
  unit: Intl.RelativeTimeFormatUnit;
  next: number;
} {
  const abs = Math.abs(ms);
  const [unit, size] = UNITS.find(([, size]) => abs >= size) ?? UNITS[UNITS.length - 1]!;
  const q = ms / size;
  const value = Math.round(q);
  // `ms` shrinks as time passes; the rounded value changes when `q` passes `value - 0.5`
  // (at most a unit away). Checked again at least daily.
  return { value, unit, next: Math.min((q - value + 0.5) * size + 1, DAY) };
}

/**
 * How long ago or how far ahead a date is, in the reader's language ("3 minutes ago",
 * "tomorrow", "in 2 weeks"), with `Intl.RelativeTimeFormat` (no locale data shipped). While
 * connected it updates itself on a timer as time passes, as often as the text can change; the
 * timer stops when it is disconnected.
 *
 * @tag ui-relative-time
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr full
 * @reserve display: inline
 */
export class UiRelativeTime extends UiElement {
  static override styles = [UiElement.baseStyles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    date: {},
    format: { reflect: true, useDefault: true },
    numeric: { reflect: true, useDefault: true },
  };

  /**
   * The date: an ISO 8601 string (`2026-12-15T09:30:00Z`) or a `Date`. A plain date
   * (`2026-12-15`) counts whole days from today ("yesterday", "in 3 days").
   */
  date: string | Date = '';

  /** Length of the text: `long` ("3 minutes ago"), `short` ("3 min. ago") or `narrow`. */
  format: Intl.RelativeTimeFormatStyle = 'long';

  /** `auto` uses words where the language has them ("yesterday", "now"); `always` uses numbers ("1 day ago"). */
  numeric: Intl.RelativeTimeFormatNumeric = 'auto';

  readonly #localize = new LocalizeController(this);
  #timer: ReturnType<typeof setTimeout> | undefined;
  /** Milliseconds until the text can change, from the last render; 0 when nothing is shown. */
  #next = 0;

  override connectedCallback(): void {
    super.connectedCallback();
    // Catch up on time spent disconnected, and start the timer again.
    this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.#timer);
    this.#timer = undefined;
  }

  /** The amount, unit and next update for `date`, or `undefined` when it cannot be read. */
  #parts() {
    const { date } = this;
    const plain = typeof date === 'string' ? parseISODate(date) : undefined;
    if (plain) {
      const now = today();
      const days =
        (Date.UTC(plain.year, plain.month - 1, plain.day) -
          Date.UTC(now.year, now.month - 1, now.day)) /
        DAY;
      // Whole days (weeks, months, years for far dates); checked again every hour.
      const far = relativeParts(days * DAY);
      return { ...(Math.abs(days) < 7 ? { value: days, unit: 'day' as const } : far), next: HOUR };
    }
    const time = date ? +new Date(date) : NaN;
    return isNaN(time) ? undefined : relativeParts(time - Date.now());
  }

  protected override updated(): void {
    // The timer runs only while connected; server rendering never gets here.
    clearTimeout(this.#timer);
    if (this.#next && this.isConnected) {
      this.#timer = setTimeout(() => this.requestUpdate(), this.#next);
    }
  }

  override render() {
    const parts = this.#parts();
    this.#next = parts?.next ?? 0;
    if (!parts) {
      if (this.date) this.warn(`cannot read the date "${String(this.date)}".`);
      return nothing;
    }
    const { date } = this;
    const text = this.#localize.relativeTime(parts.value, parts.unit, {
      numeric: this.numeric || 'auto',
      style: this.format || 'long',
    });
    return html`<time
      datetime=${typeof date === 'string' && parseISODate(date) ? date : new Date(date).toISOString()}
      >${text}</time
    >`;
  }
}
