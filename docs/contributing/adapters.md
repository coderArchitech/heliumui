# Framework adapters

How `@heliumui/react`, `@heliumui/angular` and `@heliumui/vue` are generated (TDD §14, §15; tasks P0-35, P0-36, P0-37), and where this repo differs from the TDD.

Adapters hold no component logic. They only set properties instead of attributes, expose events in the framework's idiom and bind forms. Everything is generated from `@heliumui/ui`'s `custom-elements.json`; never edit a generated file.

## Commands

| Command | What |
| --- | --- |
| `pnpm codegen` | Also regenerates every adapter (each adapter's `codegen` depends on `@heliumui/ui#codegen`) |
| `pnpm --filter @heliumui/react codegen` | One adapter: `heliumui-codegen --adapter react` |
| `pnpm codegen:check` | Fails if a committed adapter file is stale, like the other generated files |
| `pnpm size` | size-limit, then `scripts/adapter-size.ts` (adapter budgets, below) |

The generators live in `packages/codegen/src/adapters/` (`react.ts`, `angular.ts`, `vue.ts`, shared helpers in `shared.ts`). `runAdapter()` in `run.ts` resolves `@heliumui/ui/custom-elements.json` from the adapter package, generates, formats with Prettier and writes or compares, the same way as `run()` does for the components package. Tests: `packages/codegen/test/adapters.test.ts` (Vitest `node` project, on the `basic` fixture).

Each adapter's `turbo.json` makes `codegen` depend on `^codegen` (the manifest) and `build` depend on `codegen`, so a build never compiles stale wrappers.

## What the generators read

| Manifest data | Used for |
| --- | --- |
| `define()` tag and class (`componentsOf`) | One wrapper per element; name = tag without `ui-` in PascalCase (`ui-input` → `Input`) |
| Public, writable instance fields, own and inherited (`FormAssociated`) | Angular inputs; Vue raw-tag prop types |
| `@event` / `@fires` name and type | React `on*` props, Angular outputs, Vue raw-tag events |
| `@model <property> <event>` | Angular value accessor families, Vue `v-model` wrappers |

Event types that name a non-global type (`CustomEvent<UiTabsChangeDetail>`) are imported from the component's entry (`@heliumui/ui/tabs`), so a component must export its detail types from its class module.

## React (`@heliumui/react`)

- `packages/react/generated/<name>.ts`: one `'use client'` module per element with a `createComponent()` call from `@lit/react` (TDD §15 shape), plus `generated/index.ts`. `tsc` compiles them to `dist/`; the package exports `.` and `./<name>` (`@heliumui/react/input`). The wrapper imports `@heliumui/ui/<name>`, which defines the element.
- Every documented event becomes an `on<PascalCase>` prop: `input` → `onInput`, `change` → `onChange`, `ui-clear` → `onUiClear`. `onChange` keeps the DOM meaning (fires on commit; TDD §29 D2).
- Handlers are typed `Event & { currentTarget: UiInput }` (the manifest's event type plus the element), so `onInput={(e) => setEmail(e.currentTarget.value)}` type-checks. Type tests: `packages/react/test/wrappers.test-d.tsx`, checked by the package's `typecheck` with `expect-type`.
- React 18 and 19 are peer dependencies. React 19 apps can also use the raw tags with `@heliumui/ui/jsx`.
- Decision (TDD §29 open decision, default kept): `@lit/react` with the in-house generator, not `@wc-toolkit/react-wrappers`. The generator is about 60 lines and needs no extra dependency.

## Angular (`@heliumui/angular`)

Generated into `packages/angular/src/generated/` (TDD §14 path) and built with ng-packagr (partial compilation, one FESM entry point). `src/value-accessor.ts` and `src/proxy.ts` are hand-written; PRD FR-FW-2 allows hand-written forms bindings, and `proxyInputs()` is the shared runtime the generated proxies call.

- **Proxy per element**: `UiInputComponent` with `selector: 'ui-input'`, so Angular creates the real element and accepts the tag without `CUSTOM_ELEMENTS_SCHEMA`, with type-checked templates (`strictTemplates`).
- **Value accessors**, one family per `@model` pair (TDD §15 table): `value input` → `UiTextValueAccessor`, `checked change` → `UiBooleanValueAccessor`, `value change` → `UiSelectValueAccessor`, `values change` → `UiMultiValueAccessor`, `valueAsNumber input` → `UiNumberValueAccessor`, `files change` → `UiFileValueAccessor` (`ui-file-upload`, `File[]`); other pairs get `Ui<Property><Event>ValueAccessor`. Each selects `<tag>[formControlName]`, `[formControl]` and `[ngModel]`, writes the property, reports it on the event (only when the event's target is the element itself), marks touched on `focusout` and maps `setDisabledState` to `disabled`.
- `UI_COMPONENTS`, `UI_VALUE_ACCESSORS` and `UiModule` (NgModule apps) re-export everything.
- Native `input` and `change` bind directly (`(input)="…"`); `ui-*` events become typed `@Output()`s (`ui-clear` → `(uiClear)`), emitted inside `NgZone.run` so Zone.js apps update.
- Angular adds `novalidate` to every `<form>` with `FormsModule`/`ReactiveFormsModule`. Add `ngNativeValidate` to keep the components' native validation (error shown after a submit attempt, `ui-button` blocking an invalid submit); otherwise Angular's validators decide.

**Deviations from the TDD sketch** (both to meet the 0.3 kB budget; measured with `scripts/adapter-size.ts`):

| TDD §15 | Here | Why |
| --- | --- | --- |
| `@Component` with `template: '<ng-content>'` and `OnPush` | `@Directive` with the same selector, keeping the `UiInputComponent` name | A directive has no view, so children stay light DOM without `<ng-content>`; any directive on the tag satisfies Angular's unknown-element checks (compiler and runtime). About half the size of a component definition |
| One `@Input() set x(v) { this.el.x = v }` per property, `booleanAttribute` transforms | Inputs listed once in `inputs`, forwarded by `proxyInputs(this, inputs)` from a static block; boolean and number attribute strings coerced from the Lit element's own `type: Boolean`/`Number` declarations | Setters plus transforms made `ui-input`'s proxy 507 B on its own; now 316 B alone, 98 B marginal |

Input types come from the element through `ProxyInputs<El, …>` (interface merged with the proxy class), and accept attribute strings for boolean and number properties, so `<ui-input required maxlength="20">` type-checks.

**Versions.** Peer dependencies `@angular/core` and `@angular/forms` `>=17.0.0` (TDD §29 default: Angular 17, no signal inputs). The package is built with Angular 21 (the partial declarations need linker 12.0/14.0, so Angular 17+ apps link them). Angular 22 needs TypeScript 6.0 and the workspace is on 5.9, so the current major is not built or tested here yet: the playground runs Angular 21, zoneless (default) and with Zone.js.

**Known limitation.** One FESM entry point: importing anything from `@heliumui/angular` runs every `import '@heliumui/ui/<name>'`, so all elements are registered and bundled. Proxies themselves tree-shake. Secondary entry points per component (`@heliumui/angular/input`) would fix it; see the S2 spike report.

**Publishing.** ng-packagr writes `dist/package.json`; the package's `publishConfig.directory` is `dist` (with `linkDirectory`, so workspace apps resolve the built package). The release flow (P0-09/R-xx) must check that `workspace:*` is rewritten in `dist/package.json`.

## Vue (`@heliumui/vue`)

TDD §15 and §29 D7: elements are used natively, and form controls also get a wrapper so `v-model` works the same for value and checked controls.

- `packages/vue/generated/Ui<Name>.ts`: one `defineComponent` wrapper per `@model` element (`UiInput`, `UiCheckbox`). `modelValue` is typed from the model property; when it is set, the wrapper writes it as a DOM property (`'.value'` / `'.checked'` in `h()`), and it emits `update:modelValue` with the property's value on the model event, only when the event's target is the element itself. Every other attribute, listener and the default slot pass through (`inheritAttrs: false` + `mergeProps`, so an app's own `@input` still runs). Leaving `modelValue` unset keeps the control uncontrolled.
- `generated/index.ts` augments Vue's `GlobalComponents` with the wrappers and with every raw tag (`'ui-button': UiElementType<UiButton, 'variant' | …, { … }>`), the pattern from Vue's "Web Components and TypeScript" guide, so `vue-tsc` checks `<ui-button variant="…">` and `@change` handlers. `UiElementType` is in `src/types.ts`.
- `isCustomElement` (from `src/index.ts`) goes into the Vue compiler options of the app (Vite plugin or `nuxt.config.ts`).
- `ui-*` events are plain DOM events, so `@ui-clear="…"` works on raw tags and wrappers without generated code.
- `vue` `^3.4.0` is the peer dependency (PRD proposal "Vue 3.4+"). Type tests: `packages/vue/test/wrappers.test-d.ts`.

## Size budgets

PRD FR-FW-4 allows 0.3 kB per component; TDD §29 D1 adds a one-time shared adapter runtime of at most 1.5 kB. `scripts/adapter-size.ts` (part of `pnpm size`, so CI's `quality-gates` runs it) bundles each export of each built adapter on its own with Rolldown, minified, with the framework, `@heliumui/ui`, Lit and `@lit/react` external, and reports Brotli sizes like size-limit. It exits 1 when an entry is over budget. size-limit itself is not used for this because its JSON config cannot fold `ngDevMode` or run the Angular linker.
