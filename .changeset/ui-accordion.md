---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-details>` and `<ui-accordion>` (experimental), defined by `@heliumui/ui/details` and `@heliumui/ui/accordion` (which also defines `ui-details`).

```html
<ui-accordion>
  <ui-details label="Shipping" open>Orders ship within 2 business days.</ui-details>
  <ui-details label="Returns">Free for 30 days.</ui-details>
</ui-accordion>
```

- `ui-details` is a native `<details>`/`<summary>` disclosure: `label` (or slot), `suffix`, `open`, `disabled`, and cancelable `ui-open`/`ui-close` on user action only. Find-in-page opens it.
- `ui-accordion` keeps one item open unless `multiple` is set; ArrowUp, ArrowDown, Home and End move between summaries.
