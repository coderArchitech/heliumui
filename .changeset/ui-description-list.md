---
'@heliumui/ui': minor
---

New `<ui-description-list>` (experimental), imported from `@heliumui/ui/description-list`: key-value pairs from your own `<dt>` and `<dd>` elements.

```html
<ui-description-list orientation="vertical">
  <dt>Invoice</dt>
  <dd>INV-2041</dd>
  <dt>Status</dt>
  <dd>Paid</dd>
</ui-description-list>
```

- `orientation`: `horizontal` (default, details beside their term) or `vertical` (details under their term).
- Screen readers get a native description list. A term can have several details.
- Style it with `--ui-description-list-term-width`, `--ui-description-list-gap` and `--ui-description-list-term-color`.
