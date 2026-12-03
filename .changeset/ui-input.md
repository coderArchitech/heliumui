---
'@heliumui/ui': minor
---

Add `<ui-input>` (beta), imported from `@heliumui/ui/input`: a single-line text field with its label, hint and validation message built in.

- Works in forms like a native input: its value is submitted under `name`, `form.reset()` restores the `value` attribute, browser restore and autofill work, a disabled `<fieldset>` disables it, and `required`, `type`, `minlength`, `maxlength`, `pattern` and `setCustomValidity()` block submission.
- Errors show inline (no browser bubble), in a polite live region, only after the user leaves the field or tries to submit. Style them with `:state(user-invalid)` or `[data-user-invalid]`.
- Pressing Enter submits the form through its first submit button (including `<ui-button type="submit">`).
- `label` and `hint` attributes or slots, `prefix` and `suffix` slots, sizes `sm`, `md` and `lg`, types `text`, `email`, `password`, `search`, `tel` and `url`, and `clearable` (Escape also clears).
- Fires `input` on each edit and `change` on commit, never when `value` is set from code. `value` + `input` is the `v-model` / `ngModel` pair.

`custom-elements.json`, the JSX and IDE types now also list the form properties and methods that form controls inherit (`name`, `value`, `disabled`, `required`, `readonly`, `validity`, `checkValidity()`, `reportValidity()`, `setCustomValidity()` and more).

```html
<ui-input name="email" type="email" label="Work email" hint="We'll send the invite here." required></ui-input>
```
