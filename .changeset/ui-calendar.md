---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-calendar>` (experimental), defined by `@heliumui/ui/calendar`: a month grid for picking one day.

```html
<ui-calendar label="Delivery day" value="2026-11-26" min="2026-11-01"></ui-calendar>
```

- ISO 8601 `value`, `min` and `max`; `isDateDisabled(iso)` marks other days that cannot be picked.
- APG date grid keyboard: arrows, Home/End, Page Up/Down (with Shift for years), Enter/Space; arrows swap in RTL.
- Month and weekday names, digits and the first day of the week follow the locale; `first-day-of-week` overrides it.
- `ui-change` (cancelable, `detail.value`) fires when the user picks a day; setting `value` from code fires nothing.
