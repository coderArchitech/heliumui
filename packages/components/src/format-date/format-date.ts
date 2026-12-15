import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import { parseISODate } from '@heliumui/core/date';
import { LocalizeController } from '@heliumui/core/localize';

/**
 * A date and time in the reader's language, formatted with `Intl.DateTimeFormat` (no locale
 * data shipped). The language is the nearest `lang` attribute; options are attributes. With
 * no option set it shows the date in the `medium` style ("15 Dec 2026").
 *
 * @tag ui-format-date
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr full
 * @reserve display: inline
 */
export class UiFormatDate extends UiElement {
  static override styles = [UiElement.baseStyles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    date: {},
    dateStyle: { attribute: 'date-style', reflect: true },
    timeStyle: { attribute: 'time-style', reflect: true },
    weekday: { reflect: true },
    year: { reflect: true },
    month: { reflect: true },
    day: { reflect: true },
    hour: { reflect: true },
    minute: { reflect: true },
    second: { reflect: true },
    timeZoneName: { attribute: 'time-zone-name', reflect: true },
    timeZone: { attribute: 'time-zone', reflect: true },
    hourFormat: { attribute: 'hour-format', reflect: true },
  };

  /**
   * The date: an ISO 8601 string (`2026-12-15`, `2026-12-15T09:30:00Z`) or a `Date`. A plain
   * date (no time) is a calendar day, shown without a time-zone shift (`time-zone` does not
   * apply to it).
   */
  date: string | Date = '';

  /** `full`, `long`, `medium` or `short` date. Cannot be combined with the single fields. */
  dateStyle?: Intl.DateTimeFormatOptions['dateStyle'];

  /** `full`, `long`, `medium` or `short` time. Cannot be combined with the single fields. */
  timeStyle?: Intl.DateTimeFormatOptions['timeStyle'];

  /** `long`, `short` or `narrow` weekday. */
  weekday?: Intl.DateTimeFormatOptions['weekday'];

  /** `numeric` or `2-digit` year. */
  year?: Intl.DateTimeFormatOptions['year'];

  /** `numeric`, `2-digit`, `long`, `short` or `narrow` month. */
  month?: Intl.DateTimeFormatOptions['month'];

  /** `numeric` or `2-digit` day. */
  day?: Intl.DateTimeFormatOptions['day'];

  /** `numeric` or `2-digit` hour. */
  hour?: Intl.DateTimeFormatOptions['hour'];

  /** `numeric` or `2-digit` minute. */
  minute?: Intl.DateTimeFormatOptions['minute'];

  /** `numeric` or `2-digit` second. */
  second?: Intl.DateTimeFormatOptions['second'];

  /** Time zone name: `short`, `long`, `shortOffset`, `longOffset`, `shortGeneric` or `longGeneric`. */
  timeZoneName?: Intl.DateTimeFormatOptions['timeZoneName'];

  /** IANA time zone to show the time in, for example `Europe/Berlin`. Default: the reader's. */
  timeZone?: string;

  /** `12` or `24` hour clock. Default: the language's. */
  hourFormat?: '12' | '24';

  readonly #localize = new LocalizeController(this);

  /** The `Intl.DateTimeFormat` options from the attributes; `dateStyle: 'medium'` when none is set. */
  get formatOptions(): Intl.DateTimeFormatOptions {
    const options: Intl.DateTimeFormatOptions = {};
    for (const key of [
      'dateStyle',
      'timeStyle',
      'weekday',
      'year',
      'month',
      'day',
      'hour',
      'minute',
      'second',
      'timeZoneName',
      'timeZone',
    ] as const) {
      if (this[key]) (options as Record<string, unknown>)[key] = this[key];
    }
    if (this.hourFormat) options.hour12 = this.hourFormat === '12';
    // The hour format alone does not pick fields: without other options, show the date.
    const fields = Object.keys(options).filter((k) => k !== 'timeZone' && k !== 'hour12');
    if (!fields.length) options.dateStyle = 'medium';
    return options;
  }

  override render() {
    const { date } = this;
    const plain = typeof date === 'string' ? parseISODate(date) : undefined;
    // A plain date is a calendar day: format its UTC midnight in UTC, so no zone shifts it.
    const value = plain
      ? new Date(Date.UTC(plain.year, plain.month - 1, plain.day))
      : date
        ? new Date(date)
        : undefined;
    if (!value || isNaN(+value)) {
      if (date) this.warn(`cannot read the date "${String(date)}".`);
      return nothing;
    }
    const options = this.formatOptions;
    if (plain) options.timeZone = 'UTC';
    let text: string;
    try {
      text = this.#localize.date(value, options);
    } catch (error) {
      // Invalid options (an unknown time zone, styles mixed with fields).
      this.warn(String(error));
      return nothing;
    }
    return html`<time datetime=${plain ? (date as string) : value.toISOString()}>${text}</time>`;
  }
}
