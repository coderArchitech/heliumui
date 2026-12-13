---
'@heliumui/ui': minor
---

New `<ui-stat>` (experimental), imported from `@heliumui/ui/stat`: a key figure with its label and change.

```html
<ui-stat label="Revenue" value="€ 48,200" change="+12%" trend="up" hint="vs. last month"></ui-stat>
<ui-stat label="Cloud costs" value="€ 9,870" change="−8%" trend="down" sentiment="positive"></ui-stat>
```

- `trend` (`up`, `down`, `flat`) draws an arrow; `sentiment` (`positive`, `negative`, `neutral`) sets the colour, by default from the trend.
- `change-label` replaces the change for screen readers. Values are shown as given, so format them in your app.
- `label`, default (value) and `hint` slots for rich content; parts `label`, `body`, `icon`, `hint`; `--ui-stat-value-font`, `--ui-stat-positive-color`, `--ui-stat-negative-color`.
