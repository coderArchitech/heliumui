---
'@heliumui/core': minor
---

New `@heliumui/core/date` entry with plain-date helpers for date components: `PlainDate` (`{ year, month, day }`), ISO 8601 reading and writing (`parseISODate`, `toISODate`), calendar arithmetic (`addDays`, `addMonths`, `daysInMonth`, `compareDates`, `clampDate`, `dayOfWeek`, `startOfWeek`, `today`), the first day of the week from `Intl.Locale` week info (`firstDayOfWeek`, Monday where unavailable), and locale-aware numeric formatting and parsing from `formatToParts` (`formatDate`, `parseDate`, `parseDateRange`, `dateFieldOrder`), so `26.11.2026` reads as November 26 in German and `11/26/2026` in US English.
