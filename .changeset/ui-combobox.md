---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-combobox>` (experimental), defined by `@heliumui/ui/combobox`: a text field with a list of suggestions that the user filters by typing and picks one from.

```js
const country = document.querySelector('ui-combobox');
country.options = [{ value: 'de', label: 'Germany' }, { value: 'fr', label: 'France' }];
// or load them as the user types:
country.loadOptions = (query, signal) => fetch(`/api/countries?q=${query}`, { signal }).then((r) => r.json());
```

- Options are data (`{ value, label, disabled? }`), filtered by label with the match marked; lists over 100 options render only the rows in view.
- `loadOptions(query, signal)` is called on open and 150 ms after the last keystroke; a newer call aborts the older one.
- `free-text` accepts text that matches no option. The value is a string submitted under `name`; `required` and `form.reset()` work as on native inputs.
- `input` and `change` fire only on user actions, never when `value` is set from code. Arrow keys, Enter and Escape follow the APG combobox pattern; focus stays in the text field.
- Generated `Combobox` (React), `UiCombobox` (Vue, `v-model`) and the Angular `UiTextValueAccessor`.

`@heliumui/core/localize`: new translation key `noResults`. Apps that register their own `Translation` objects must add it.
