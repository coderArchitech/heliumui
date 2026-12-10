/**
 * Plain-date helpers (TDD §17): dates as `{ year, month, day }` objects, ISO 8601 strings,
 * calendar arithmetic, locale parsing from `Intl.DateTimeFormat#formatToParts` and the first
 * day of the week from `Intl.Locale` week info.
 *
 * Plain dates carry no time or time zone, so no day shifts from `Date` and UTC offsets. The
 * arithmetic goes through `Date.UTC`, which never meets a daylight-saving gap. The helpers are
 * small pure functions so they can be swapped for `Temporal.PlainDate` once it is Baseline.
 *
 * @module
 */
import { cached } from './localize.js';

/** A calendar date with no time or time zone. `month` is 1–12, `day` 1–31. */
export interface PlainDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** Day of the week, `0` Sunday to `6` Saturday, as `Date#getDay()`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const DAY = 864e5;

/** The plain date of a UTC timestamp. */
const fromTime = (time: number): PlainDate => {
  const d = new Date(time);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
};

/** UTC midnight of `date`; out-of-range days roll over. Years 0–99 stay as written. */
const toTime = ({ year, month, day }: PlainDate): number =>
  new Date(0).setUTCFullYear(year, month - 1, day);

/**
 * A plain date from its parts, or `undefined` when the day does not exist (`2026-02-30`).
 *
 * @param year - The year, for example 2026.
 * @param month - The month, 1–12.
 * @param day - The day of the month.
 */
export function plainDate(year: number, month: number, day: number): PlainDate | undefined {
  const date = { year, month, day };
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month)
    ? date
    : undefined;
}

/**
 * Reads an ISO 8601 calendar date (`2026-11-26`). Anything else, or a day that does not
 * exist, gives `undefined`.
 *
 * @param value - The string to read.
 */
export function parseISODate(value: string | null | undefined): PlainDate | undefined {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(value ?? '');
  return m ? plainDate(+m[1]!, +m[2]!, +m[3]!) : undefined;
}

/**
 * Writes a plain date as ISO 8601 (`2026-11-26`).
 *
 * @param date - The date.
 */
export function toISODate(date: PlainDate): string {
  return new Date(toTime(date)).toISOString().slice(0, 10);
}

/**
 * The number of days in a month.
 *
 * @param year - The year.
 * @param month - The month, 1–12.
 */
export function daysInMonth(year: number, month: number): number {
  return fromTime(toTime({ year, month: month + 1, day: 0 })).day;
}

/**
 * `date` moved by a number of days (negative to go back).
 *
 * @param date - The start date.
 * @param days - Days to add.
 */
export function addDays(date: PlainDate, days: number): PlainDate {
  return fromTime(toTime(date) + days * DAY);
}

/**
 * `date` moved by a number of months, keeping the day where it exists and otherwise taking
 * the month's last day (January 31 plus one month is February 28 or 29).
 *
 * @param date - The start date.
 * @param months - Months to add; 12 per year.
 */
export function addMonths(date: PlainDate, months: number): PlainDate {
  const index = date.year * 12 + date.month - 1 + months;
  const year = Math.floor(index / 12);
  const month = index - year * 12 + 1;
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
}

/**
 * Compares two dates: negative when `a` is earlier, `0` when equal, positive when later.
 *
 * @param a - The first date.
 * @param b - The second date.
 */
export function compareDates(a: PlainDate, b: PlainDate): number {
  return a.year - b.year || a.month - b.month || a.day - b.day;
}

/**
 * `date` limited to `min` and `max` (either may be left out).
 *
 * @param date - The date.
 * @param min - The earliest date allowed.
 * @param max - The latest date allowed.
 */
export function clampDate(date: PlainDate, min?: PlainDate, max?: PlainDate): PlainDate {
  if (min && compareDates(date, min) < 0) return min;
  if (max && compareDates(date, max) > 0) return max;
  return date;
}

/**
 * The day of the week of `date`, `0` Sunday to `6` Saturday.
 *
 * @param date - The date.
 */
export function dayOfWeek(date: PlainDate): Weekday {
  return new Date(toTime(date)).getUTCDay() as Weekday;
}

/**
 * The first day of the week that contains `date`.
 *
 * @param date - The date.
 * @param firstDay - The week's first day, `0` Sunday to `6` Saturday.
 */
export function startOfWeek(date: PlainDate, firstDay: Weekday): PlainDate {
  return addDays(date, -((new Date(toTime(date)).getUTCDay() - firstDay + 7) % 7));
}

/** Today in the user's time zone. */
export function today(): PlainDate {
  const now = new Date();
  return fromTime(now.getTime() - now.getTimezoneOffset() * 6e4);
}

/** `Intl.Locale` week info: a getter in older engines, a method since 2024. */
type WeekInfoLocale = Intl.Locale & {
  getWeekInfo?: () => { firstDay: number };
  weekInfo?: { firstDay: number };
};

/**
 * The first day of the week for a locale (`0` Sunday to `6` Saturday) from `Intl.Locale`
 * week info, or Monday where the engine has none (TDD §17).
 *
 * @param locale - A BCP 47 language tag, for example `en-US` (Sunday) or `de` (Monday).
 */
export function firstDayOfWeek(locale: string): Weekday {
  try {
    const l = new Intl.Locale(locale) as WeekInfoLocale;
    // Week info counts 1 (Monday) to 7 (Sunday).
    const day = (l.getWeekInfo?.() ?? l.weekInfo)?.firstDay;
    if (day) return (day % 7) as Weekday;
  } catch {
    // An invalid tag: fall through.
  }
  return 1;
}

/** A date field in a locale's numeric date pattern. */
export type DateField = 'year' | 'month' | 'day';

/**
 * The order of year, month and day in a locale's short numeric date, from
 * `Intl.DateTimeFormat#formatToParts` (`['month', 'day', 'year']` for `en-US`,
 * `['day', 'month', 'year']` for `de`, `['year', 'month', 'day']` for `ja`).
 *
 * @param locale - A BCP 47 language tag.
 */
export function dateFieldOrder(locale: string): DateField[] {
  return dateFormat(locale)
    .formatToParts(0)
    .map((part) => part.type)
    .filter((type): type is DateField => type === 'year' || type === 'month' || type === 'day');
}

/**
 * The locale's numeric date format: two-digit day and month, full year, Latin digits and the
 * Gregorian calendar (so `ar-EG` and `fa` round-trip through {@link parseDate}), in UTC.
 */
const dateFormat = (locale: string) =>
  cached(Intl.DateTimeFormat, locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
    calendar: 'gregory',
    numberingSystem: 'latn',
  });

/**
 * Formats a plain date in a locale's numeric pattern, the form {@link parseDate} reads
 * back: `11/26/2026` (`en-US`), `26.11.2026` (`de`), `2026/11/26` (`ja`).
 *
 * @param date - The date.
 * @param locale - A BCP 47 language tag.
 */
export function formatDate(date: PlainDate, locale: string): string {
  return dateFormat(locale).format(toTime(date));
}

/**
 * Reads `count` dates from typed text: the numbers are taken three at a time, in the locale's
 * field order, or year-month-day when a group starts with a 3- or 4-digit number (ISO 8601).
 * A two-digit year means 2000–2099. Text with letters or 5-digit numbers is not a date.
 */
function readDates(text: string, locale: string, count: number): PlainDate[] | undefined {
  const n = /[^\d\s.,/\-\u2013\u2014~\u200e\u200f]|\d{5}/.test(text)
    ? []
    : (text.match(/\d+/g) ?? []);
  if (n.length !== count * 3) return undefined;
  const dates: PlainDate[] = [];
  for (let i = 0; i < n.length; i += 3) {
    const f = {} as Record<DateField, number>;
    const order: DateField[] = n[i]!.length > 2 ? ['year', 'month', 'day'] : dateFieldOrder(locale);
    order.forEach((field, j) => (f[field] = +n[i + j]!));
    const date = plainDate(f.year < 100 ? f.year + 2000 : f.year, f.month, f.day);
    if (!date) return undefined;
    dates.push(date);
  }
  return dates;
}

/**
 * Reads a date typed in a locale's numeric pattern (`26.11.2026` in German, `11/26/2026` in
 * US English), with any of the usual separators, or as ISO 8601 (`2026-11-26`, in every
 * locale). A two-digit year means 2000–2099. Returns `undefined` for anything else, including
 * days that do not exist.
 *
 * @param text - What the user typed.
 * @param locale - A BCP 47 language tag.
 */
export function parseDate(text: string, locale: string): PlainDate | undefined {
  return readDates(text, locale, 1)?.[0];
}

/**
 * Reads a date range: two dates as {@link parseDate} reads them, separated by a hyphen, en or
 * em dash, `~` or `/` (`26.11.2026 – 03.12.2026`, the ISO 8601 interval
 * `2026-11-26/2026-12-03`). The dates are returned in the order typed.
 *
 * @param text - What the user typed.
 * @param locale - A BCP 47 language tag.
 */
export function parseDateRange(text: string, locale: string): [PlainDate, PlainDate] | undefined {
  return readDates(text, locale, 2) as [PlainDate, PlainDate] | undefined;
}
