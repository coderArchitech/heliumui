---
'@heliumui/ui': minor
---

New `<ui-badge>` (experimental), imported from `@heliumui/ui/badge`: a small status or count marker.

```html
<ui-badge variant="danger">Overdue</ui-badge>
<ui-badge count="120" label="More than 99 unread messages"></ui-badge>
<ui-badge dot variant="success" label="Online"></ui-badge>
```

- `variant`: `neutral` (default), `info`, `success`, `warning`, `danger`; `size`: `sm`, `md` (default), `lg`.
- `count` shows a number, capped at `max` (99 by default) as "99+". `dot` shows only a dot.
- `label` sets what screen readers hear instead of the visual content; a `dot` needs one.
- Colours can be changed with `--ui-badge-bg`, `--ui-badge-color`, `--ui-badge-border-color` and `--ui-badge-radius`.
