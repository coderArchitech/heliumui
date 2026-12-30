# @heliumui/angular

Angular bindings for the [`@heliumui/ui`](../components) web components, generated from its Custom Elements Manifest: a standalone proxy directive per element (typed inputs and outputs, no `CUSTOM_ELEMENTS_SCHEMA`) and `ControlValueAccessor`s for Reactive Forms and `ngModel`. They hold no component logic.

> **Pre-release.** This package is at `0.0.0` and not published to npm yet. Of the 75 elements, `ui-button`, `ui-checkbox` and `ui-input` are `@status beta` and the rest `experimental`, so their APIs may change before 1.0. To use it today, build it from the [heliumui repository](https://github.com/coderArchitech/heliumui#using-the-packages-before-they-are-published).

## Install

```sh
npm install @heliumui/angular @heliumui/tokens
```

Peer dependencies: `@angular/core` and `@angular/forms` `>=17.0.0`. The package is built with Angular 21 (partial compilation, so Angular 17 and later link it) and tested in an Angular 21 app, zoneless and with Zone.js; Angular 17–20 and 22 are not tested yet. Dependencies installed with it: `@heliumui/ui` and `tslib`.

Add the theme and the pre-upgrade CSS to `angular.json` (`architect.build.options.styles`):

```json
"styles": [
  "node_modules/@heliumui/tokens/dist/all.css",
  "node_modules/@heliumui/ui/dist/styles/global.css",
  "src/styles.css"
]
```

## Use

```ts
import { Component } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiModule } from '@heliumui/angular';

@Component({
  selector: 'app-sign-up',
  imports: [UiModule, ReactiveFormsModule, FormsModule],
  template: `
    <form ngNativeValidate (submit)="submit($event)">
      <ui-input
        label="Email"
        type="email"
        name="email"
        required
        clearable
        [formControl]="email"
        (change)="saveDraft()"
      ></ui-input>
      <ui-checkbox label="Accept terms" name="terms" required [(ngModel)]="terms"></ui-checkbox>
      <ui-button type="submit" variant="primary">Submit</ui-button>
    </form>
  `,
})
export class SignUpComponent {
  readonly email = new FormControl('', { nonNullable: true, validators: Validators.email });
  terms = false;

  saveDraft() {}

  submit(event: SubmitEvent) {
    event.preventDefault();
    console.log(Object.fromEntries(new FormData(event.target as HTMLFormElement)));
  }
}
```

- Value accessors select the 14 form controls (table below) with `formControlName`, `formControl` or `ngModel`. They write the property, report it on the element's own model event, mark the control touched on `focusout` and map `setDisabledState` to `disabled`.
- **`ngNativeValidate`:** `FormsModule` and `ReactiveFormsModule` add `novalidate` to every `<form>`. Add `ngNativeValidate` to keep the components' native validation (inline error after a submit attempt, `ui-button` blocking an invalid submit); without it only Angular's validators decide.
- Native `input` and `change` bind directly (`(change)="…"`); `ui-*` events become typed camel-case outputs (`ui-close` → `(uiClose)` on `ui-dialog`), emitted inside `NgZone`. Events fire on user interaction only, never when a form control writes a value.
- Boolean and number attributes accept strings in templates (`required`, `maxlength="20"`) and are type-checked under `strictTemplates`.

## Entry points

`@heliumui/angular` (one entry point):

| Export | What it is |
| --- | --- |
| `Ui<Name>Component` | A standalone proxy directive for every element (75), selector = the tag: `UiButtonComponent` (`ui-button`), `UiDatePickerComponent` (`ui-date-picker`), `UiTabPanelComponent` (`ui-tab-panel`), … |
| `UiTextValueAccessor` | `ui-input`, `ui-textarea`, `ui-combobox` (`value: string`, on `input`) |
| `UiNumberValueAccessor` | `ui-number-input` (`valueAsNumber`, on `input`) |
| `UiBooleanValueAccessor` | `ui-checkbox`, `ui-switch` (`checked`, on `change`) |
| `UiSelectValueAccessor` | `ui-select`, `ui-radio-group`, `ui-segmented-control`, `ui-date-picker`, `ui-date-range-picker` (`value: string`, on `change`) |
| `UiMultiValueAccessor` | `ui-checkbox-group`, `ui-multi-select` (`values: string[]`, on `change`) |
| `UiFileValueAccessor` | `ui-file-upload` (`files: File[]`, on `change`) |
| `UI_COMPONENTS`, `UI_VALUE_ACCESSORS` | Arrays for a standalone component's `imports` |
| `UiModule` | All of the above, for NgModule apps or one import |
| `UiValueAccessor`, `proxyInputs`, `ProxyInputs` | The shared base classes the generated code uses |

**Known limitation:** importing anything from `@heliumui/angular` registers and bundles every element, because the package has a single entry point. The proxies themselves tree-shake. From `pnpm size`, each proxy adds up to 276 B min + brotli (most under 100 B; `UiDataGridComponent` is the largest) on top of a 1,226 B shared runtime (`proxyInputs` and the value accessors).

## Links

- [heliumui README](https://github.com/coderArchitech/heliumui#readme): theming, accessibility, other frameworks
- [How the adapters are generated](https://github.com/coderArchitech/heliumui/blob/main/docs/contributing/adapters.md)
- [Contributing](https://github.com/coderArchitech/heliumui/blob/main/CONTRIBUTING.md) · [Security policy](https://github.com/coderArchitech/heliumui/blob/main/SECURITY.md)

## License

MIT
