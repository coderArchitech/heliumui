---
'@heliumui/core': minor
'@heliumui/ui': minor
---

First release of `@heliumui/core` and the `@heliumui/ui` package skeleton. Both ship as unbundled ES2022 modules (one file per source module) with TypeScript declarations.

`@heliumui/core` provides:

- `UiElement`, the base class for `ui-*` components: shared host styles (`UiElement.baseStyles`), `emit()` for bubbling, composed events, a dev-only `warn()`, and `UiElement.version`.
- `define(tag, ctor)` from `@heliumui/core/define`. Defining a tag that already exists never throws. In development builds, a second copy of the library claiming the same tag logs one warning that says how to fix it.
- `defineWithPrefix(prefix, { name: Class })`, which registers components under your own prefix (`<acme-button>`) so two library versions can share a page.
- A global version registry. Run `globalThis[Symbol.for('heliumui.ui.versions')]` in the console to see which library versions a page loaded.
- `@heliumui/core/env`, which exports `DEV`. It is `true` under the `development` export condition (dev servers) and `false` otherwise, so dev-only warnings are removed from production builds.

All modules can be imported in Node without a DOM, for server-side rendering.

`@heliumui/ui` does not contain any components yet.
