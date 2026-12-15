---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/vue': minor
'@heliumui/angular': minor
---

New `<ui-breadcrumbs>` and `<ui-breadcrumb-item>` (experimental), imported from `@heliumui/ui/breadcrumbs`: the path from the top level to the current page, in a navigation landmark.

```html
<ui-breadcrumbs label="Breadcrumb" max-items="3" expand-label="Show all">
  <ui-breadcrumb-item href="/">Home</ui-breadcrumb-item>
  <ui-breadcrumb-item href="/customers">Customers</ui-breadcrumb-item>
  <ui-breadcrumb-item href="/customers/acme">Acme</ui-breadcrumb-item>
  <ui-breadcrumb-item>Invoice 418</ui-breadcrumb-item>
</ui-breadcrumbs>
```

- The last item is the current page (`aria-current="page"`).
- `max-items` collapses the middle items behind a button that shows them all.
- `--ui-breadcrumbs-gap` and `--ui-breadcrumb-item-max-width` (long names end with an ellipsis).
