---
'@heliumui/ui': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-checkbox-group>` (experimental), imported from `@heliumui/ui/checkbox-group`: a labelled group of `ui-checkbox` elements that submits every checked value under one name and validates as a whole.

```html
<ui-checkbox-group label="Notify me by" name="channels" required>
  <ui-checkbox label="Email" value="email"></ui-checkbox>
  <ui-checkbox label="SMS" value="sms"></ui-checkbox>
</ui-checkbox-group>
```

- Submits one `channels` entry per checked box, like `<select multiple>`. Leave the checkboxes' own `name` empty.
- `required` means at least one box checked; the error shows after focus leaves the group or a submit attempt.
- `values` (string array) and `change` are the binding pair: Vue `v-model` (`UiCheckboxGroup` wrapper), Angular forms (`UiMultiValueAccessor`), React `values` plus `onChange`. Setting `values` from code fires no events.
- The group fires `input` and `change` for the user's toggles; the checkboxes' own events stop at the group.
- `label`/`hint` (attributes or slots), `orientation="horizontal"`, and `disabled`/`readonly` for every checkbox.
