---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-number-input>` (experimental), defined by `@heliumui/ui/number-input`: a field for a number with stepper buttons, shown and typed in the user's number format.

```html
<ui-number-input label="Seats" name="seats" min="1" max="500" value="25"></ui-number-input>
```

- The number shows in the page language's format (`1,234.5`, `1.234,5`) and is read back from it; `formatOptions` takes `Intl.NumberFormat` options such as a currency or unit.
- `value` is a plain number string submitted under `name`; `valueAsNumber` is the number (`NaN` when empty).
- `min`, `max` and `step` bound the stepper buttons and the APG spinbutton keys (arrows, Page Up/Down, Home/End) and are validated with the browser's messages; text that is not a number shows "Enter a number.".
- `input` fires per edit and step, `change` when the user commits a different value; neither fires when the value is set from code.
- Generated `NumberInput` (React), `UiNumberInput` (Vue, `v-model` with a number) and the Angular `UiNumberValueAccessor` (`valueAsNumber`).

`@heliumui/core/localize`: new `LocalizeController#parseNumber(text, options)` and translation keys `increment`, `decrement` and `invalidNumber`. Apps that register their own `Translation` objects must add the keys.
