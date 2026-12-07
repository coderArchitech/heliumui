---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-select>`, `<ui-option>` and `<ui-option-group>` (experimental), all defined by `@heliumui/ui/select`: a button that opens a list of options, of which the user picks one, submitted as one value.

```html
<ui-select label="Country" name="country" placeholder="Choose a country" required>
  <ui-option-group label="Europe">
    <ui-option value="de">Germany</ui-option>
    <ui-option value="fr">France</ui-option>
  </ui-option-group>
  <ui-option value="jp">Japan</ui-option>
</ui-select>
```

- The select is the form control: it submits the selected option's `value` under its `name`. The `value` attribute is the initial value and what `form.reset()` restores. Nothing is selected by default; `placeholder` shows until the user chooses.
- The list opens in the top layer below the button (above it when there is no room), at least as wide, and scrolls past `--ui-select-panel-max-height`. Focus moves to the selected option while it is open and returns to the button when it closes.
- Keyboard: Enter, Space and the arrow keys open the list; the arrow keys, Home and End move through it; Enter or Space picks; Tab picks and moves on; Escape closes. Typing selects the matching option on the closed select, and moves to it in the open list. Disabled options are skipped.
- `required` needs a value; the error shows after focus leaves the select or a submit attempt.
- `value` and `change` are the binding pair: Vue `v-model` (`UiSelect` wrapper), Angular forms (`UiSelectValueAccessor`), React `value` plus `onChange` on `Select` with `Option` and `OptionGroup` children. Setting `value` or `open` from code fires no events; `ui-open` and `ui-close` fire when the user opens and closes the list.
- `label`/`hint` (attributes or slots), `placeholder`, `size`, `disabled` and `readonly` on the select; `value`, `label` (the text shown once chosen) and `disabled` on each option; `label` on each group.
