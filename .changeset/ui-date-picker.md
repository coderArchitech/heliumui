---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-date-picker>` (experimental), defined by `@heliumui/ui/date-picker`: a form field for one date, typed in the locale's order or picked from a calendar popover.

```html
<ui-date-picker label="Start date" name="start" value="2026-11-26" min="2026-01-01" required></ui-date-picker>
```

- The value is an ISO 8601 date, submitted under `name`; `form.reset()`, `required`, `min` and `max` work as on native inputs. `isDateDisabled(iso)` rejects other dates.
- Typed text (`11/26/2026`, `26.11.2026`, ISO) is read on Enter or blur; `input` and `change` fire only when the user commits a different value, never when `value` is set from code.
- ArrowDown opens the calendar (APG date grid keys), Escape closes it, and focus returns to the field.
- Generated `DatePicker` (React), `UiDatePicker` (Vue, `v-model`) and the Angular value accessor.

`@heliumui/core/localize`: new translation keys `chooseDate`, `invalidDate` and `dateUnavailable`; `cached()` (the shared `Intl` formatter cache) is exported. Apps that register their own `Translation` objects must add the keys.
