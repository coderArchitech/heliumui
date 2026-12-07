---
'@heliumui/ui': minor
'@heliumui/angular': patch
'@heliumui/vue': minor
---

New `<ui-switch>` (experimental), imported from `@heliumui/ui/switch`: an on/off switch for a setting, associated with its form like a checkbox.

```html
<ui-switch name="digest" label="Weekly digest" checked></ui-switch>
```

- Submits `value` (default `on`) under `name` when on, nothing when off; `form.reset()` restores the `checked` attribute; `required` means it must be on.
- Space and Enter toggle it. Screen readers announce it as a switch ("on"/"off").
- `checked` and `change` are the binding pair: Vue `v-model` (`UiSwitch` wrapper), Angular forms (`UiBooleanValueAccessor` now also selects `ui-switch`), React `checked` plus `onChange`.
- `label`/`hint` (attributes or slots), sizes, `readonly`, and `--ui-switch-width`, `--ui-switch-height`, `--ui-switch-checked-bg`.
