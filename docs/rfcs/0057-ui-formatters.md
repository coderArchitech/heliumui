---
status: accepted
date: 2026-12-15
tag: ui-format-date, ui-format-number, ui-relative-time
class: UiFormatDate, UiFormatNumber, UiRelativeTime
priority: P1
task: P2-30
size-tier: simple
---

# RFC-0057: `ui-format-date`, `ui-format-number`, `ui-relative-time`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

PRD catalogue: "Formatters: built on `Intl`; no locale data shipped" (FR-I18N-2). Dates, numbers and relative times
appear in every table, card and feed; formatting them in the app with `toLocale*String()` ignores the subtree `lang`
the components follow and repeats option plumbing. TDD §17 already has `LocalizeController#date/number/relativeTime`
with cached formatters; these elements expose them declaratively.

Not for: input (`ui-date-picker`, `ui-number-input`), headline metrics (`ui-stat`).

## Properties and attributes

`ui-format-date` (all reflect except `date`):

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `date` | `date` | `string \| Date` | `''` | ISO 8601 or `Date`; a plain date is a calendar day (formatted in UTC, `time-zone` ignored). |
| `dateStyle`, `timeStyle` | `date-style`, `time-style` | `full \| long \| medium \| short` | — | `Intl` styles. |
| `weekday`, `year`, `month`, `day`, `hour`, `minute`, `second`, `timeZoneName` | same, kebab-case | `Intl` field values | — | Single fields. |
| `timeZone` | `time-zone` | `string` | — | IANA zone. |
| `hourFormat` | `hour-format` | `'12' \| '24'` | — | `hour12`. |

No option → `dateStyle: 'medium'`. `formatOptions` (read-only) returns the `Intl.DateTimeFormatOptions`.

`ui-format-number` (all reflect):

| Property | Attribute | Type | Default |
| --- | --- | --- | --- |
| `value` | `value` | `number` | — |
| `type` | `type` | `'decimal' \| 'currency' \| 'percent' \| 'unit'` | `'decimal'` |
| `currency`, `currencyDisplay` | `currency`, `currency-display` | `string`, `Intl` values | — |
| `unit`, `unitDisplay` | `unit`, `unit-display` | `string`, `Intl` values | — |
| `notation`, `signDisplay` | `notation`, `sign-display` | `Intl` values | — |
| `noGrouping` | `no-grouping` | `boolean` | `false` |
| `minimumIntegerDigits`, `minimumFractionDigits`, `maximumFractionDigits` | kebab-case | `number` | — |

`ui-relative-time`:

| Property | Attribute | Type | Default | Reflects |
| --- | --- | --- | --- | --- |
| `date` | `date` | `string \| Date` | `''` | no |
| `format` | `format` | `'long' \| 'short' \| 'narrow'` | `'long'` | yes |
| `numeric` | `numeric` | `'auto' \| 'always'` | `'auto'` | yes |

## Events

None.

## Slots

None: the content is the formatted value.

## CSS parts, custom states and custom properties

None. The hosts are inline and inherit text styles; the date elements render a `<time datetime>` inside the shadow root.

## Methods

None.

## Keyboard map

None (not interactive).

## Accessibility

Text in the page, read as shown; `<time datetime>` carries the machine value. `ui-relative-time` is deliberately not a
live region, so its updates never interrupt a screen reader. No ID references.

## Form association

Not form controls.

## Size, core modules and SSR

`@size simple` each: format-date 636 B, format-number 511 B, relative-time 807 B (1.5 kB budget). Core:
`LocalizeController` (`date`, `number`, `relativeTime`, cached `Intl` formatters, nearest `lang`, re-render on
`<html lang>` changes) and `@heliumui/core/date` (`parseISODate`, `today`). No new core exports, so the 1.5 kB localize
entry (at budget) and the shared runtime (12.45/13 kB) are unchanged.

SSR: no DOM access at import (Node test). `ui-relative-time` starts its timer in `updated()` and only while connected,
so server rendering keeps none; `disconnectedCallback` clears it and `connectedCallback` re-renders to catch up. The
timer is set for the moment the rounded value changes (at most a unit away, at least daily), not on a fixed interval.

## Built-in strings and formatting

No translation keys: every string comes from `Intl`. Invalid options (a currency type without `currency`, an unknown
time zone, styles mixed with fields) render nothing and log a development warning, rather than throwing in render.

## Alternatives considered

- **One `ui-format` element with a `type`:** mixes unrelated option sets and attribute names.
- **`title` with the absolute date on `ui-relative-time`:** mouse-only, and some screen readers read it as a
  description of every timestamp; left to the app (pair with `ui-format-date`).
- **Re-rendering on the element's own `lang` change:** `lang` is a native property; observing it would shadow it on
  every component. Changing `lang` on the element (not an ancestor or `<html>`) needs `requestUpdate()`, as for every
  localised component (TDD §17).

## Open questions

- `Intl.DurationFormat` (`ui-format-duration`) once it is Baseline.
- Byte-size helper (`kB`/`MB` auto-scaling) on `ui-format-number` (`unit` needs the app to pick the unit today).
- `@status experimental` until design sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
