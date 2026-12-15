---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/vue': minor
'@heliumui/angular': minor
---

New formatters (experimental), each its own entry: `<ui-format-date>` (`@heliumui/ui/format-date`), `<ui-format-number>` (`@heliumui/ui/format-number`) and `<ui-relative-time>` (`@heliumui/ui/relative-time`). They format with the browser's `Intl` in the nearest `lang`; no locale data is shipped.

```html
<ui-format-date date="2026-12-15" date-style="long"></ui-format-date>
<ui-format-number value="1234.5" type="currency" currency="EUR"></ui-format-number>
<ui-relative-time date="2026-12-15T09:30:00Z"></ui-relative-time>
```

- `ui-format-date`: `Intl.DateTimeFormat` options as attributes (`date-style`, `time-style`, single fields, `time-zone`, `hour-format`); plain dates are never shifted by a time zone.
- `ui-format-number`: `type` decimal/currency/percent/unit, `notation`, `sign-display`, digit options, `no-grouping`.
- `ui-relative-time`: "3 minutes ago", "yesterday", "in 2 weeks"; updates itself on a timer while in the document and stops when removed.
