---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
'@heliumui/core': minor
---

New `<ui-radio-group>` and `<ui-radio>` (experimental), both defined by `@heliumui/ui/radio-group`: a labelled set of options of which the user picks exactly one, submitted as one value.

```html
<ui-radio-group label="Plan" name="plan" value="pro" required>
  <ui-radio label="Free" value="free"></ui-radio>
  <ui-radio label="Pro" value="pro"></ui-radio>
  <ui-radio label="Team" value="team"></ui-radio>
</ui-radio-group>
```

- The group is the form control: it submits the checked radio's `value` under its `name` (nothing while none is checked). The `value` attribute is the initial choice and what `form.reset()` restores.
- One tab stop. The arrow keys move between the options and check them (left and right are mirrored in right-to-left text), Home and End go to the first and last, Space checks the focused option. Disabled options are skipped; a `readonly` group lets people look through the options without changing the choice.
- `required` needs a choice; the error shows after focus leaves the group or a submit attempt.
- `value` and `change` are the binding pair: Vue `v-model` (`UiRadioGroup` wrapper), Angular forms (`UiSelectValueAccessor`), React `value` plus `onChange` on `RadioGroup` with `Radio` children. Setting `value` from code fires no events.
- `label`/`hint` (attributes or slots) and `orientation="horizontal"` on the group; `label` (attribute or slot), `value` and `disabled` on each radio.

`ui-checkbox-group` and `ui-radio-group` show a translated "Select at least one option." / "Select an option." when `required` and empty, instead of the browser's message for their hidden control. Translations gain the keys `selectAtLeastOne` and `selectOne` (`@heliumui/core/localize`); apps that register their own translation add them.
