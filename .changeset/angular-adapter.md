---
'@heliumui/angular': minor
---

New package `@heliumui/angular` for Angular 17 and later, generated from the Custom Elements Manifest:

- A standalone proxy for every element (`UiInputComponent` selects `ui-input`), so templates are type-checked without `CUSTOM_ELEMENTS_SCHEMA`. Inputs set the element's properties; `ui-*` events are typed outputs (`(uiClear)`), native `(input)` and `(change)` bind directly.
- Value accessors for Reactive Forms and `ngModel`: `UiTextValueAccessor` (`ui-input`) and `UiBooleanValueAccessor` (`ui-checkbox`).
- `UiModule` for NgModule apps, and `UI_COMPONENTS` / `UI_VALUE_ACCESSORS` for standalone `imports`.

```ts
@Component({
  imports: [UiModule, ReactiveFormsModule],
  template: `<form ngNativeValidate><ui-input label="Email" required [formControl]="email"></ui-input></form>`,
})
```

Works zoneless and with Zone.js. Add `ngNativeValidate` to a form to keep the components' built-in validation messages; Angular otherwise adds `novalidate`.
