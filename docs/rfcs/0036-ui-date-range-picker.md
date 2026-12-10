---
status: accepted
date: 2026-12-10
tag: ui-date-range-picker
class: UiDateRangePicker
priority: P1
task: P2-14
size-tier: complex
---

# RFC-0036: `ui-date-range-picker`

## Problem and use cases

PRD: "Presets (last 7 days, this quarter), two-month view". Reports, filters and bookings need a period: a first and a
last day that depend on each other. TDD §20: two-month calendar and a preset list; range hover preview; Escape clears
the in-progress range; value as `start` and `end`; presets are data. TDD §10: the form value is `FormData` with
`name-start` and `name-end`, the restore state a JSON string.

Not for: one date (`ui-date-picker`), times, open-ended ranges (one day missing).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | – | `string` (ISO 8601 interval) | `''` | – | `@model value change`: `2026-11-26/2026-12-03`. From code: no events, replaces typed text. |
| `defaultValue` | `value` | `string` | `''` | – | Initial value; `form.reset()` restores it. |
| `start`, `end` | – | `string` (ISO date), read-only | `''` | – | The two days of `value`. |
| `presets` | – | `DateRangePreset[]` (`{ label, start, end }`) | `[]` | – | Buttons beside the calendar. |
| `name`, `disabled`, `required`, `readonly` | same | | | yes | `FormAssociated`. |
| `label`, `hint`, `placeholder`, `size`, `min`, `max`, `first-day-of-week`, `isDateDisabled`, `open` | | | | | As `ui-date-picker` (RFC-0035). The placeholder is the pattern twice. |

`value` is one string, not two properties, so that the generated `v-model`, Angular value accessor and React
`value`/`onChange` bind it like every other `@model value change` control; `start` and `end` are derived.

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `input`, `change` | Together, when the user commits a different range: typed text is read, the second day is picked or a preset is chosen | – | no |
| `ui-open` | The user opens the calendar | – | no |
| `ui-close` | The calendar closes after a user action: `select`, `trigger`, `blur`, `light-dismiss` | `{ source }` | yes, except `light-dismiss` |

The first pick fires nothing: the value changes only when the range is complete.

## Slots

`label`, `hint` (as `ui-date-picker`).

## CSS parts, custom states and custom properties

Parts: those of `ui-date-picker` plus `presets` (the group) and `preset` (each button); `header` and `body` repeat per
month. States: `open`, `user-invalid`. Properties: `--ui-date-picker-*` (the field) and `--ui-calendar-*`, including
`--ui-calendar-range-bg` for the days between and the preview.

## Methods

`show()`, `hide()`, `focus()`.

## Keyboard map

`dateRangePickerKeyboard`: the `ui-date-picker` map, except that Enter/Space in the calendar start the range on the
first press and end it (close, return focus) on the second, and Escape clears a started range before it closes.

## Accessibility

As RFC-0035 (non-modal `popover="auto"` dialog from a text field). Two grids, one per month, each `aria-labelledby` its
own title in the same shadow root; the roving tabindex spans both, so the calendar is one tab stop. Days in the range
(first, last and between) are `aria-selected`. The preview while choosing is visual only (`data-preview`); the
started first day is announced as selected. Presets are a labelled `group` of `aria-pressed` buttons, before the grids
in tab order.

## Form association

`FormAssociated` with `formValue()` returning `FormData` (`<name>-start`, `<name>-end`; both empty strings when there
is no range, as two native date inputs would submit) and `formState()` a JSON pair, as TDD §10. Validity mirrors two
hidden `<input type="date">` (first and last day) with `required`, `min` and `max`; the first failing one is the
validation target. Unreadable text (`invalidDate`) and an unavailable first or last day (`dateUnavailable`) are custom
validity on the first. Days between may be unavailable.

## Size, core modules and SSR

`complex` (8 kB). The entry holds the range logic, presets and styles; `DateField` is budgeted with `ui-date-picker`
and `CalendarView` with `ui-calendar` (sibling imports, codegen.md), so a page with both pickers pays once. Core:
as RFC-0035, plus `parseDateRange`. SSR: the field renders; the popover opens only on the client.

## Built-in strings and formatting

New key `presets`. The field text joins two `formatDate` dates with ` – ` (an en dash, which `parseDateRange` reads
back); calendar names from `LocalizeController#date()`.

## Alternatives considered

- **Two properties, `start` and `end`, as the model:** the adapters bind one model property per control; the ISO
  interval is a standard single string. `start`/`end` are offered as getters.
- **Two text inputs:** two tab stops and two labels for one value; a single input with a range pattern follows the
  TDD's one-field picker.
- **One month:** the PRD asks for two; on a narrow panel the months wrap under each other.
- **Built-in "Last 7 days" presets:** depend on today and the app's time zone and wording; presets are data (TDD §20),
  and the docs show how to compute them.

## Open questions

- An open-ended range (only a start) is not supported; the value is all or nothing.
- The preview is not announced; a live "N days" summary may help screen reader users (NVDA/VoiceOver pass).
