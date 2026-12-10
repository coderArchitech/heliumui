---
status: accepted
date: 2026-12-10
tag: ui-calendar
class: UiCalendar
priority: P1
task: P2-12
size-tier: medium
---

# RFC-0034: `ui-calendar`

## Problem and use cases

PRD: "Standalone month grid with APG grid keyboard". Booking pages, schedules and day filters show a month and let
people pick a day. The same grid is the panel of `ui-date-picker` and (two months) `ui-date-range-picker`, so it is
built once as a controller (`CalendarView`, `src/calendar/calendar-view.ts`) that all three render in their own shadow
root: no picker nests `<ui-calendar>` (TDD §8, §13).

Not for: typed dates in forms (`ui-date-picker`), ranges (`ui-date-range-picker`), dates far from today such as a
birth date (typing is faster).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `value` | `string` (ISO 8601 date) | `''` | yes | The selected day. Setting it from code fires nothing and shows its month. |
| `min`, `max` | `min`, `max` | `string` (ISO date) | – | yes | Earliest and latest day the user can pick and the keys can reach. |
| `firstDayOfWeek` | `first-day-of-week` | `number` (0–6) | locale | yes | Week start override; else `Intl.Locale` week info, else Monday (TDD §17). |
| `isDateDisabled` | – | `(iso: string) => boolean` | – | – | Days that cannot be picked (TDD §20). |
| `label` | `label` | `string` | `''` | yes | Names a `group` around the grid, shown above it. |
| `disabled` | `disabled` | `boolean` | `false` | yes | Nothing focusable or pickable. |
| `readonly` | `readonly` | `boolean` | `false` | yes | Focusable, not pickable. |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-change` | The user picks a different day (click, Enter, Space) | `{ value: string }` | yes: keeps the current value |

## Slots

| Slot | Content |
| --- | --- |
| `label` | Rich label content (the `label` attribute for plain text). |

## CSS parts, custom states and custom properties

Parts: `label`, `header` (title row with the month buttons, one per month), `body` (the day grid). Custom properties:
`--ui-calendar-day-size`, `--ui-calendar-day-radius`, `--ui-calendar-selected-bg` (paired with
`--ui-color-action-primary-fg`), `--ui-calendar-range-bg` (paired with `--ui-color-selection-fg`). The pickers' panels
use the same grid styles and the same `--ui-calendar-*` properties, so one set of hooks themes every calendar.

## Methods

`focus()` moves focus to the tabbable day (after the next update).

## Keyboard map

Exported as `calendarKeyboard` (from `calendar-view.ts`, re-exported by the class module), the APG date picker dialog
grid keys:

| Key | Action |
| --- | --- |
| ArrowRight / ArrowLeft | Next / previous day (swapped in RTL) |
| ArrowDown / ArrowUp | Same day next / last week |
| Home / End | First / last day of the week |
| PageDown / PageUp | Same day next / last month (day clamped to the month's last day) |
| Shift+PageDown / Shift+PageUp | Same day next / last year |
| Enter, Space | Select the focused day |

## Accessibility

APG [date picker dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/) grid,
"data-driven items" placement (TDD §12): the `<table role="grid">`, its title, the cells and the month buttons are all
rendered in the component's shadow root, so `aria-labelledby` never crosses a boundary. The grid is named by the month
title (a polite live region); cells are named by the full date (`Intl.DateTimeFormat` with weekday, day, month and
year), with `aria-selected`, `aria-current="date"` (today) and `aria-disabled` (out of range or `isDateDisabled`).
One day is tabbable (roving tabindex within the shadow root, not `aria-activedescendant`, as the APG example does).
Focus moves into the grid only after a key in the grid or `focus()`, never on a plain re-render, so a picker's text
field keeps focus (lesson from P2-01).

## Form association

Not a form control: no `name`, no validity. `ui-date-picker` is the form field.

## Size, core modules and SSR

`medium` (4 kB); the budget includes `CalendarView` and its styles, which the pickers import as sibling modules (their
entries ignore them, as `ui-icon-button` ignores `ui-icon`'s registry). Core: `@heliumui/core/date` (P2-11),
`LocalizeController`, `HasSlotController`. The chevrons are drawn inline rather than imported from
`@heliumui/core/icons`, which would add them to the base runtime (6.98/7 kB). SSR: renders on the server (dates come
from `Intl`); "today" is the server's date until hydration.

## Built-in strings and formatting

`previousMonth`, `nextMonth` (existing keys). Month titles, weekday headers, day numbers and cell names come from
`LocalizeController#date()` with the nearest `lang`, so digits follow the locale (Arabic-Indic in `ar-EG`).

## Alternatives considered

- **`<button>` in each cell:** buttons cannot carry `aria-selected`; the APG example focuses the cells themselves.
- **Days of the adjacent months in the grid:** left empty, which keeps two-month views and ranges unambiguous.
- **Variable week count:** six rows always, so a popover does not change height between months.
- **Core `CalendarController`:** the shared runtime is at 11.28/12 kB; the grid lives in the components package and is
  budgeted with `ui-calendar` instead (deviation from "core template functions", recorded in TDD §20).

## Open questions

- `ui-change` rather than native `input`/`change` and no `@model`: the calendar is not a form control (as `ui-tabs`).
  Revisit if apps want `v-model` on it.
- No week numbers, multiple selection or a month/year picker yet (APG does not require them).
- The first day of the week falls back to Monday in engines without `Intl.Locale` week info (Firefox today), so
  US-English users there see Monday first unless `first-day-of-week="0"` is set.
