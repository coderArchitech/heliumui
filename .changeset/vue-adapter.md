---
'@heliumui/vue': minor
---

New package `@heliumui/vue` for Vue 3.4 and later, generated from the Custom Elements Manifest:

- `v-model` wrappers for the form controls, `UiInput` and `UiCheckbox`, so value and checked controls bind the same way. Other attributes, listeners and slots pass through.
- Template types for the wrappers and every raw `ui-*` tag (`GlobalComponents`), checked by `vue-tsc`.
- `isCustomElement`, for the Vue compiler options, so every other `ui-*` element is used natively.

```ts
// vite.config.ts
import { isCustomElement } from '@heliumui/vue';
vue({ template: { compilerOptions: { isCustomElement } } });
```

```vue
<UiInput v-model="email" label="Email" type="email" required />
<ui-button variant="primary" type="submit">Save</ui-button>
```
