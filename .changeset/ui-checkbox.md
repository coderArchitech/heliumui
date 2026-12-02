---
'@heliumui/ui': minor
---

Add `<ui-checkbox>` (beta), imported from `@heliumui/ui/checkbox`: a checkbox with its label, hint and validation message built in.

- Works in forms like a native checkbox: when checked it submits `value` (default `on`) under `name`, unchecked it submits nothing; `form.reset()` restores the `checked` attribute; browser restore works; a disabled `<fieldset>` disables it; `required` blocks submission until it is checked.
- `checked` (property) and the `checked` attribute (the initial state, as on native checkboxes), `indeterminate` for "select all" parents (cleared by the user's next toggle), `readonly`, and sizes `sm`, `md` and `lg`.
- Errors show inline, after the user leaves it or tries to submit. Style states with `:state(checked)`, `:state(indeterminate)` and `:state(user-invalid)`.
- Fires `input` and `change` when the user toggles it, never when `checked` is set from code. `checked` + `change` is the `v-model` / `ngModel` pair.

```html
<ui-checkbox name="terms" label="I accept the terms" required></ui-checkbox>
```
