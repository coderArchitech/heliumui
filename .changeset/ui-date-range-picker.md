---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-date-range-picker>` (experimental), defined by `@heliumui/ui/date-range-picker`: a form field for a period, typed in the locale's order, picked in a two-month calendar or chosen from presets.

```html
<ui-date-range-picker label="Stay" name="stay" value="2026-11-26/2026-12-03"></ui-date-range-picker>
```

- The value is an ISO 8601 interval (`2026-11-26/2026-12-03`) with read-only `start` and `end`; a form receives `stay-start` and `stay-end`. `form.reset()`, `required`, `min` and `max` work as on native inputs.
- The first pick starts the range and the second ends it, with a hover preview between; Escape clears a started range.
- `presets` takes `{ label, start, end }` objects, shown as buttons beside the calendar.
- `input` and `change` fire only when the user commits a different range, never when `value` is set from code.
- Generated `DateRangePicker` (React), `UiDateRangePicker` (Vue, `v-model`) and the Angular value accessor.

`@heliumui/core/localize`: new translation key `presets`. Apps that register their own `Translation` objects must add it.
