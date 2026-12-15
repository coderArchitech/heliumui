---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/vue': minor
'@heliumui/angular': minor
---

New `<ui-grid>` (experimental), imported from `@heliumui/ui/grid`: responsive columns with token gaps.

```html
<ui-grid columns="4" style="--ui-grid-min-column-width: 12rem">
  <ui-card>…</ui-card>
  <ui-card>…</ui-card>
</ui-grid>
```

- Columns are at least `--ui-grid-min-column-width` (16rem) wide and drop as the grid narrows, from its own width (no media queries, no JavaScript); `columns` is the maximum.
- `gap` (`none`, `sm`, `md`, `lg`) or `--ui-grid-gap`, and `align`.
