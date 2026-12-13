---
'@heliumui/ui': minor
---

New `<ui-button-group>` (experimental), imported from `@heliumui/ui/button-group`: attaches related buttons into one unit.

```html
<ui-button-group label="Calendar range" roving>
  <ui-button>Day</ui-button>
  <ui-button>Week</ui-button>
  <ui-button>Month</ui-button>
</ui-button-group>
```

- Works with `ui-button`, `ui-icon-button` and a `ui-menu` around a button; only the outer corners are rounded (`--ui-button-group-radius`), mirrored in right-to-left text.
- `orientation="vertical"` stacks the buttons.
- `roving` makes the group one tab stop with arrow-key focus and the `toolbar` role; name the group with `label`.
