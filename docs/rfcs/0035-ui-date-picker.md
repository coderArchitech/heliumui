---
status: accepted
date: 2026-12-10
tag: ui-date-picker
class: UiDatePicker
priority: P1
task: P2-13
size-tier: complex
---

# RFC-0035: `ui-date-picker`

## Problem and use cases

PRD: "Typed entry plus calendar; min, max, disabled dates; locale formats; ISO value". Forms need one date (start,
due, delivery) that people either type or look up in a month view. TDD §20: an `ui-input`-style field plus a calendar
grid in a popover; typing works without opening; parsing from `formatToParts` patterns; `isDateDisabled(date)`; ISO
value.

Not for: ranges (`ui-date-range-picker`), an always-visible month (`ui-calendar`), times (`ui-time-picker`, P2).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | – | `string` (ISO date) | `''` | – | `@model value change`. From code: no events, replaces typed text. |
| `defaultValue` | `value` | `string` | `''` | – | Initial value; `form.reset()` restores it. |
| `name`, `disabled`, `required`, `readonly` | same | | | yes | `FormAssociated`. |
| `label`, `hint` | same | `string` | `''` | yes | Label and help text (plus slots). |
| `placeholder` | `placeholder` | `string` | locale pattern | yes | Default `MM/DD/YYYY`, `DD.MM.YYYY`, … from `formatToParts`. |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | |
| `min`, `max` | same | `string` (ISO date) | – | yes | Not pickable outside; typed dates outside are `rangeUnderflow`/`rangeOverflow`. |
| `firstDayOfWeek` | `first-day-of-week` | `number` | locale | yes | As `ui-calendar`. |
| `isDateDisabled` | – | `(iso: string) => boolean` | – | – | Not pickable; typed: custom error `dateUnavailable`. |
| `open` | `open` | `boolean` | `false` | yes | From code: no events, no focus move. |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `input`, `change` | Together, when the user commits a different value: typed text is read (Enter, leaving the field) or a day is picked | – | no |
| `ui-open` | The user opens the calendar (button, ArrowDown) | – | no |
| `ui-close` | The calendar closes after a user action: `select`, `trigger`, `blur`, `light-dismiss` | `{ source }` | yes, except `light-dismiss` |

The inner input's per-keystroke `input` events are stopped: the value changes only when the text is read, so
`v-model`/CVA consumers never see a half-typed date.

## Slots

| Slot | Content |
| --- | --- |
| `label` | Rich label content. |
| `hint` | Rich help text. |

## CSS parts, custom states and custom properties

Parts: `label`, `field`, `control` (text input), `icon` (calendar glyph in the button), `panel` (popover), `header`,
`body` (the grid), `hint`, `error`. States: `open`, `user-invalid`. Properties: `--ui-date-picker-radius`, `-height`,
`-bg`, `-border-color`, plus the calendar's `--ui-calendar-*` hooks (one set for every calendar).

## Methods

`show()`, `hide()` (no events, no focus move), `focus()` (the text input, `delegatesFocus`).

## Keyboard map

`datePickerKeyboard`: in the field, Enter reads the typed date and ArrowDown opens the calendar (reading typed text
first); in the calendar, the `ui-calendar` keys, Enter/Space choose and close, Escape closes. ArrowLeft/ArrowRight
swap in RTL.

## Accessibility

APG [date picker dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/), but the
dialog is a non-modal `popover="auto"` (TDD §11 lists the date picker panel under auto popovers): Escape and outside
clicks close it natively, Tab out closes it. Single native control placement for the field (label, hint, error and
input in one shadow root, `delegatesFocus`) and data-driven placement for the grid (the `CalendarView` of RFC-0034 in
the same shadow root): no ID reference crosses a boundary. Focus returns to the element focused when the calendar
opened (`OverlayController`). Re-renders never move focus (tested with the text input focused while the calendar is
open and the typed date moves it).

## Form association

`FormAssociated`; the form value is the ISO string (TDD §10 table). Validity mirrors a hidden native
`<input type="date">` with `required`, `min` and `max`, so those messages are the browser's; text that is not a date
and `isDateDisabled` dates are set as custom validity on it (`invalidDate`, `dateUnavailable`), so an app's own
`setCustomValidity()` still wins. Reset clears typed text; restore uses the ISO string.

## Size, core modules and SSR

`complex` (8 kB): 3.3 kB, with `CalendarView` budgeted in `ui-calendar` and the shared field (`DateField`,
`date-field.ts`, also the base of `ui-date-range-picker`) in this entry. Core: `FormAssociated`, `OverlayController`,
`LocalizeController`, `HasSlotController`, `@heliumui/core/date`. Glyph drawn inline (base runtime budget). SSR: the
field renders; the popover opens only on the client.

## Built-in strings and formatting

New keys `chooseDate`, `invalidDate`, `dateUnavailable`; the calendar's `previousMonth`, `nextMonth`. Field text and
placeholder from `formatDate` (Latin digits, Gregorian calendar, so they read back in every locale); calendar names
and digits from `LocalizeController#date()`.

## Alternatives considered

- **Segmented inputs (day, month, year spinbuttons):** heavier and harder with screen readers; TDD §20 picks
  `formatToParts` parsing of free text.
- **Parsing while typing:** half-typed dates (`1/2/20`) would become values; the text is read on Enter or blur.
- **A modal dialog (APG example):** TDD §11 uses `popover="auto"`; light dismiss suits a field.
- **Nesting `<ui-calendar>`:** forbidden (TDD rule 1); the grid controller is rendered directly.

## Open questions

- Placeholder letters are English (`MM/DD/YYYY`, also in German); a translated pattern needs per-locale letters.
- Typed non-Latin digits (Arabic-Indic) are not read yet (`@heliumui/core/date`).
- Enter reads the text but does not submit the form, unlike `ui-input`.
