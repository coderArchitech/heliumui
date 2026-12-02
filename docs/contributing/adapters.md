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

## Size budgets

PRD FR-FW-4 allows 0.3 kB per component; TDD §29 D1 adds a one-time shared adapter runtime of at most 1.5 kB. `scripts/adapter-size.ts` (part of `pnpm size`, so CI's `quality-gates` runs it) bundles each export of each built adapter on its own with Rolldown, minified, with the framework, `@heliumui/ui`, Lit and `@lit/react` external, and reports Brotli sizes like size-limit. It exits 1 when an entry is over budget. size-limit itself is not used for this because its JSON config cannot fold `ngDevMode` or run the Angular linker.
