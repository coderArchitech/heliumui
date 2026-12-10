// Plain-date helpers (TDD §17): ISO strings, arithmetic, week info and locale parsing. Runs in
// the browser project because parsing and week info depend on each engine's `Intl`.
import { describe, expect, test } from 'vitest';

import {
  addDays,
  addMonths,
  clampDate,
  compareDates,
  dateFieldOrder,
  dayOfWeek,
  daysInMonth,
  firstDayOfWeek,
  formatDate,
  parseDate,
  parseDateRange,
  parseISODate,
  plainDate,
  startOfWeek,
  toISODate,
  today,
  type PlainDate,
} from './date.js';

const d = (iso: string) => parseISODate(iso)!;

describe('ISO dates', () => {
  test('reads and writes ISO 8601 calendar dates', () => {
    expect(parseISODate('2026-11-26')).toEqual({ year: 2026, month: 11, day: 26 });
    expect(toISODate({ year: 2026, month: 3, day: 7 })).toBe('2026-03-07');
    expect(toISODate({ year: 33, month: 1, day: 1 })).toBe('0033-01-01');
  });

  test('rejects other shapes and days that do not exist', () => {
    for (const bad of ['', '2026-1-01', '2026-02-30', '2026-13-01', '2026-11-26T00:00', null]) {
      expect(parseISODate(bad)).toBeUndefined();
    }
    expect(plainDate(2024, 2, 29)).toEqual({ year: 2024, month: 2, day: 29 });
    expect(plainDate(2026, 2, 29)).toBeUndefined();
    expect(plainDate(2026, 0, 1)).toBeUndefined();
  });
});

describe('arithmetic', () => {
  test('counts the days in each month, leap years included', () => {
    expect(daysInMonth(2026, 1)).toBe(31);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(1900, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(2026, 4)).toBe(30);
  });

  test('adds days across months and years, keeping years below 100 as written', () => {
    expect(addDays(d('2026-12-31'), 1)).toEqual(d('2027-01-01'));
    expect(addDays(d('2026-03-01'), -1)).toEqual(d('2026-02-28'));
    expect(addDays(d('2026-03-28'), 7)).toEqual(d('2026-04-04'));
    expect(toISODate(addDays({ year: 50, month: 1, day: 1 }, 1))).toBe('0050-01-02');
  });

  test('adds months, taking the last day when the day does not exist', () => {
    expect(addMonths(d('2026-01-31'), 1)).toEqual(d('2026-02-28'));
    expect(addMonths(d('2024-01-31'), 1)).toEqual(d('2024-02-29'));
    expect(addMonths(d('2026-01-15'), -1)).toEqual(d('2025-12-15'));
    expect(addMonths(d('2026-11-26'), 12)).toEqual(d('2027-11-26'));
    expect(addMonths(d('2024-02-29'), -12)).toEqual(d('2023-02-28'));
  });

  test('compares and clamps', () => {
    expect(compareDates(d('2026-01-01'), d('2026-01-02'))).toBeLessThan(0);
    expect(compareDates(d('2026-02-01'), d('2026-01-31'))).toBeGreaterThan(0);
    expect(compareDates(d('2026-02-01'), d('2026-02-01'))).toBe(0);
    const min = d('2026-01-10');
    const max = d('2026-01-20');
    expect(clampDate(d('2026-01-01'), min, max)).toBe(min);
    expect(clampDate(d('2026-02-01'), min, max)).toBe(max);
    expect(clampDate(d('2026-01-15'), min, max)).toEqual(d('2026-01-15'));
    expect(clampDate(d('2026-01-15'))).toEqual(d('2026-01-15'));
  });

  test('finds the day of the week and the start of the week', () => {
    expect(dayOfWeek(d('2026-11-26'))).toBe(4); // a Thursday
    expect(startOfWeek(d('2026-11-26'), 1)).toEqual(d('2026-11-23'));
    expect(startOfWeek(d('2026-11-26'), 0)).toEqual(d('2026-11-22'));
    expect(startOfWeek(d('2026-11-22'), 1)).toEqual(d('2026-11-16'));
    expect(startOfWeek(d('2026-11-28'), 6)).toEqual(d('2026-11-28'));
  });

  test('today is the local date', () => {
    const now = new Date();
    expect(today()).toEqual({
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
    });
  });
});

describe('locale', () => {
  test('first day of the week comes from week info, else Monday', () => {
    const l = new Intl.Locale('en-US') as Intl.Locale & {
      getWeekInfo?: () => unknown;
      weekInfo?: unknown;
    };
    const hasWeekInfo = !!(l.getWeekInfo ?? l.weekInfo);
    expect(firstDayOfWeek('en-US')).toBe(hasWeekInfo ? 0 : 1);
    expect(firstDayOfWeek('de-DE')).toBe(1);
    expect(firstDayOfWeek('not a locale!')).toBe(1);
  });

  test('field order follows formatToParts', () => {
    expect(dateFieldOrder('en-US')).toEqual(['month', 'day', 'year']);
    expect(dateFieldOrder('de')).toEqual(['day', 'month', 'year']);
    expect(dateFieldOrder('ja')).toEqual(['year', 'month', 'day']);
  });

  test.each([
    ['en-US', '11/26/2026'],
    ['de', '26.11.2026'],
    ['en-GB', '26/11/2026'],
    ['ja', '2026/11/26'],
  ])('formats in the numeric pattern of %s', (locale, text) => {
    expect(formatDate(d('2026-11-26'), locale)).toBe(text);
  });

  test.each(['en-US', 'de', 'ja', 'ko', 'ar-EG', 'fa', 'he', 'th', 'zh-CN', 'hu'])(
    'formatted dates read back in %s (Latin digits, Gregorian calendar)',
    (locale) => {
      const date = d('2026-03-07');
      expect(parseDate(formatDate(date, locale), locale), formatDate(date, locale)).toEqual(date);
    },
  );

  test('reads typed dates in the locale order with any separator', () => {
    const want: PlainDate = d('2026-11-26');
    expect(parseDate('26.11.2026', 'de')).toEqual(want);
    expect(parseDate(' 26/11/2026 ', 'de')).toEqual(want);
    expect(parseDate('11/26/2026', 'en-US')).toEqual(want);
    expect(parseDate('11-26-26', 'en-US')).toEqual(want);
    expect(parseDate('2026-11-26', 'en-US')).toEqual(want); // ISO works everywhere
  });

  test('rejects text that is not a date', () => {
    for (const bad of [
      '',
      'tomorrow',
      '26.11',
      '26.11.2026.1',
      '31.02.2026',
      '26 Nov 2026',
      '1.1.20260',
    ]) {
      expect(parseDate(bad, 'de'), bad).toBeUndefined();
    }
  });

  test('reads date ranges and ISO intervals', () => {
    const want = [d('2026-11-26'), d('2026-12-03')];
    expect(parseDateRange('26.11.2026 – 03.12.2026', 'de')).toEqual(want);
    expect(parseDateRange('11/26/2026 - 12/3/2026', 'en-US')).toEqual(want);
    expect(parseDateRange('2026-11-26/2026-12-03', 'en-US')).toEqual(want);
    expect(parseDateRange('26.11.2026', 'de')).toBeUndefined();
    expect(parseDateRange('26.11.2026 – 31.02.2026', 'de')).toBeUndefined();
    expect(parseDateRange('from 26.11.2026 to 03.12.2026', 'de')).toBeUndefined();
  });
});
