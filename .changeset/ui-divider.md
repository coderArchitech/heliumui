---
'@heliumui/ui': minor
---

New `<ui-divider>` (experimental), imported from `@heliumui/ui/divider`: a line between groups of content.

```html
<ui-divider></ui-divider>
<ui-divider label="or"></ui-divider>
<ui-divider orientation="vertical"></ui-divider>
```

- `orientation`: `horizontal` (default) or `vertical`; a vertical divider stretches to the height of its row.
- `label` (attribute or `label` slot) shows text in the middle of the line and names the separator for screen readers.
- Style it with `--ui-divider-color`, `--ui-divider-width` and `--ui-divider-spacing`.
