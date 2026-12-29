# @heliumui/vue

Vue 3 bindings for the [`@heliumui/ui`](../components) web components, generated from its Custom Elements Manifest: `v-model` wrappers for the 14 form controls, template types for every raw `ui-*` tag, and `isCustomElement` for the Vue compiler. Other elements are used as plain tags. The wrappers hold no component logic.

> **Pre-release.** This package is at `0.0.0` and not published to npm yet. Of the 75 elements, `ui-button`, `ui-checkbox` and `ui-input` are `@status beta` and the rest `experimental`, so their APIs may change before 1.0. To use it today, build it from the [heliumui repository](https://github.com/coderArchitech/heliumui#using-the-packages-before-they-are-published).

## Install

```sh
npm install @heliumui/vue @heliumui/tokens
```

Peer dependency: `vue` `^3.4.0`. Dependency installed with it: `@heliumui/ui`. Tested with Vue 3.5 (Vite) and Nuxt 4 (SSR).

## Set up

Tell the Vue compiler that `ui-*` tags are custom elements:

```ts
// vite.config.ts
import vue from '@vitejs/plugin-vue';
import { isCustomElement } from '@heliumui/vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue({ template: { compilerOptions: { isCustomElement } } })],
});
```

```ts
// nuxt.config.ts
import { isCustomElement } from '@heliumui/vue';

export default defineNuxtConfig({
  css: ['@heliumui/tokens/all.css', '@heliumui/ui/styles/global.css'],
  vue: { compilerOptions: { isCustomElement } },
});
```

With Vite, import the CSS once in `main.ts`: `import '@heliumui/tokens/all.css'; import '@heliumui/ui/styles/global.css';`.

## Use

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { UiCheckbox, UiInput } from '@heliumui/vue';
// Elements without a wrapper are used as plain tags; import them to define them.
import '@heliumui/ui/button';

const email = ref('');
const terms = ref(false);

function submit(event: Event) {
  event.preventDefault();
  console.log(Object.fromEntries(new FormData(event.target as HTMLFormElement)));
}
</script>

<template>
  <form @submit="submit">
    <UiInput v-model="email" label="Email" type="email" name="email" required clearable />
    <UiCheckbox v-model="terms" label="Accept terms" name="terms" required />
    <ui-button type="submit" variant="primary">Submit</ui-button>
  </form>
</template>
```

- `v-model` writes the model property (`value`, `checked`, `values`, `valueAsNumber` or `files`) as a DOM property and updates on the element's own model event (table below). Leave `v-model` off to keep a control uncontrolled.
- Every other attribute, listener (`@input`, `@change`) and the default slot pass through to the element.
- Events fire on user interaction only, never when a bound ref changes.
- Raw tags are typed too: `vue-tsc` checks `<ui-button variant="…">` and the event types of `@change` on `<ui-checkbox>`. `ui-*` events are plain DOM events (`@ui-open="…"`).

## Entry points

`@heliumui/vue`:

| Export | Element | `modelValue` | Updated on |
| --- | --- | --- | --- |
| `UiInput` | `<ui-input>` | string | `input` |
| `UiTextarea` | `<ui-textarea>` | string | `input` |
| `UiCombobox` | `<ui-combobox>` | string | `input` |
| `UiNumberInput` | `<ui-number-input>` | number (`valueAsNumber`) | `input` |
| `UiCheckbox` | `<ui-checkbox>` | boolean (`checked`) | `change` |
| `UiSwitch` | `<ui-switch>` | boolean (`checked`) | `change` |
| `UiCheckboxGroup` | `<ui-checkbox-group>` | string[] (`values`) | `change` |
| `UiMultiSelect` | `<ui-multi-select>` | string[] (`values`) | `change` |
| `UiRadioGroup` | `<ui-radio-group>` | string | `change` |
| `UiSegmentedControl` | `<ui-segmented-control>` | string | `change` |
| `UiSelect` | `<ui-select>` | string | `change` |
| `UiDatePicker` | `<ui-date-picker>` | ISO date string (`YYYY-MM-DD`) | `change` |
| `UiDateRangePicker` | `<ui-date-range-picker>` | ISO 8601 interval string (`start/end`) | `change` |
| `UiFileUpload` | `<ui-file-upload>` | File[] (`files`) | `change` |

| Other export | What it is |
| --- | --- |
| `isCustomElement` | `(tag) => tag.startsWith('ui-')`, for the Vue compiler options |
| `UiElementType` (type) | The type used to declare raw tags in `GlobalComponents` |

Importing the package also augments Vue's `GlobalComponents` with the wrappers and every `ui-*` tag. Each wrapper adds 15–45 B min + brotli in an app (from `pnpm size`).

## Links

- [heliumui README](https://github.com/coderArchitech/heliumui#readme): theming, accessibility, other frameworks
- [How the adapters are generated](https://github.com/coderArchitech/heliumui/blob/main/docs/contributing/adapters.md)
- [Contributing](https://github.com/coderArchitech/heliumui/blob/main/CONTRIBUTING.md) · [Security policy](https://github.com/coderArchitech/heliumui/blob/main/SECURITY.md)

## License

MIT
