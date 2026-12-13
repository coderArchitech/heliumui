---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-multi-select>` (experimental), defined by `@heliumui/ui/multi-select`: a text field for picking several values from a searchable list. Each pick becomes a chip in the field.

```js
const skills = document.querySelector('ui-multi-select');
skills.options = [{ value: 'css', label: 'CSS' }, { value: 'ts', label: 'TypeScript' }];
skills.values = ['ts']; // from code: no events
```

- `values` (an array) is the model; `defaultValues` is what `form.reset()` restores. The form gets one entry per value under `name` (`formData.getAll('skills')`), and `required` asks for at least one value.
- Typing filters `options` (or calls `loadOptions(query, signal)`, as in `ui-combobox`). Enter or a click toggles an option and keeps the list open; Backspace in the empty field or a chip's remove button removes a value.
- `input` and `change` fire only on user actions, never when `values` is set from code.
- Generated `MultiSelect` (React, `values` and `onChange`), `UiMultiSelect` (Vue, `v-model` with an array) and the Angular `UiMultiValueAccessor` (`[formControl]`, `[(ngModel)]`).

`ui-combobox` adapters: the React `Combobox` no longer has an `onType` prop, the Angular `UiComboboxComponent` no longer has a `(type)` output, and the JSX, Svelte and Vue types no longer list a `type` event. The element never fired such an event; the manifest listed it by mistake.
