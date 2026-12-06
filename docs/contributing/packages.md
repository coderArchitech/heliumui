# Adding a workspace package

Every package under `packages/`, `apps/` or `tools/` follows the same layout so Turborepo, TypeScript project references and the lint tasks pick it up with no root changes beyond one `references` entry.

## TypeScript: `tsconfig.json` and `tsconfig.build.json`

The shared compiler options live in [`tsconfig.base.json`](../../tsconfig.base.json) (TDD §4). Do not override `experimentalDecorators`, `useDefineForClassFields`, `verbatimModuleSyntax` or `isolatedModules` in a package: Lit's decorators and the unbundled ESM build depend on them.

Each published package has two files:

| File | Covers | Emits | Used by |
| --- | --- | --- | --- |
| `tsconfig.json` | `src/`, tests, stories, configs | Nothing (`noEmit`) | Editors, `typecheck` task, ESLint |
| `tsconfig.build.json` | `src/` only, minus tests and stories | Declarations to `dist/` | `build` task, `tsc -b` from the root |

`packages/<name>/tsconfig.json`

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "noEmit": true },
  "include": ["src", "test", "*.config.ts"]
}
```

`packages/<name>/tsconfig.build.json`

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "composite": true,
    "rootDir": "src",
    "outDir": "dist",
    "emitDeclarationOnly": true,
    "tsBuildInfoFile": "dist/tsconfig.build.tsbuildinfo"
  },
  "include": ["src"],
  "exclude": ["src/**/*.test.ts", "src/**/*.stories.ts"],
  "references": [{ "path": "../core/tsconfig.build.json" }]
}
```

- `references` lists the `tsconfig.build.json` of every workspace package this one imports, so `tsc -b` builds them in dependency order.
- Vite emits the JavaScript (P0-18). `tsc` only emits declarations, which is why the build config uses `emitDeclarationOnly`. Exception: `@heliumui/tokens` has no Vite build; `tsc` emits its JavaScript too (see `packages/tokens/README.md`).
- `tsBuildInfoFile` must sit inside `dist/`. `vite build` empties `dist/` first, which deletes the build info too, so `tsc` emits the declarations again. If the build info sat next to the config, `tsc` would think nothing changed and skip the declarations. Keep `"!dist/**/*.tsbuildinfo"` in `files` so it is not published.
- Set `"types": []` in `tsconfig.build.json` so Node and test globals cannot leak into the published declarations.
- Add the package's `tsconfig.build.json` to the `references` list in the root [`tsconfig.json`](../../tsconfig.json). The root file is a solution file only: `"files": []`, no compiler options.
- Tool packages under `tools/` run directly on Node 24 (type stripping), have no build step and are not referenced from the root. Their `tsconfig.json` uses `module: NodeNext`, `allowImportingTsExtensions`, `erasableSyntaxOnly` and `noEmit`, as in [`tools/check-deps`](../../tools/check-deps/tsconfig.json).

## Scripts each package defines

Turborepo runs a task only in packages that define a script of that name (TDD §4).

| Script | Typical command |
| --- | --- |
| `build` | `vite build && tsc -p tsconfig.build.json` |
| `codegen` | Manifest and generated files ([codegen.md](codegen.md)) |
| `typecheck` | `tsc -p tsconfig.json` |
| `lint` | `eslint . && stylelint "src/**/*.styles.ts" --allow-empty-input`, plus `publint --strict` in published packages |
| `test` | `vitest run --root ../.. packages/<dir>/` (root config, see [testing.md](testing.md)), or `node --test` for tool packages |
| `dev` | Watch mode |

ESLint, Stylelint and Prettier are installed once at the root; packages do not add them as dependencies. ESLint and Stylelint find the root config by walking up from the package directory.

Turborepo's `test` task declares `coverage/**` as outputs. A package that writes no coverage adds a `turbo.json` with `"extends": ["//"]` and `"test": { "outputs": [] }`, as `tools/check-deps` does.

## Library build (Vite 8)

`packages/core` and `packages/components` follow TDD §5:

- `vite.config.ts` in library mode, ESM only, `target: 'es2022'`, not minified, with source maps. `preserveModules` + `preserveModulesRoot: 'src'` emit one `dist/*.js` module per source module. Vite 8 bundles with Rolldown, so the options go in `build.rolldownOptions` (the TDD's `rollupOptions` is the Vite ≤ 7 name).
- Entries come from `node:fs` `globSync`: every non-test module in core, and `src/*.ts` plus `src/*/*.ts` (minus styles, tests and stories) in components.
- `lit`, `@lit/*` and (in components) `@heliumui/core` stay external. `__VERSION__` is defined from `package.json`.
- `publint --strict` runs in `lint`, not in `build` as TDD §5 says, because the task asked for it in the package lint. It needs `dist/`, so these packages have a `turbo.json` that makes `lint` depend on `build`.

### Exports

`@heliumui/core`'s exports map is written by hand. `@heliumui/ui`'s is generated from the component list by `pnpm codegen` (P0-34, [codegen.md](codegen.md)); do not edit its `exports`, `sideEffects`, `files`, `customElements` or `web-types` fields.

- `@heliumui/core`: `.` (`UiElement`, `KeyboardMap` types and the runtime modules), one subpath per module (`./announce`, `./define`, `./form-associated`, `./has-slot`, `./icons`, `./localize`, `./overlay`, `./position-fallback`, `./presence`, `./resize`, `./roving-tabindex`, `./styles`, `./typeahead`), `./env`, `./package.json`. `sideEffects: false`. What each module does: [core.md](core.md).
- `@heliumui/ui`: `.`, `./<name>` and `./<name>/class` per component, `./styles/global.css`, `./styles/layout.css`, `./custom-elements.json`, `./jsx`, `./svelte`, the IDE data files and `./package.json`; see [codegen.md](codegen.md#exports-map).

### Dev and production builds (`env`)

`src/env.dev.ts` (`DEV = true`) and `src/env.prod.ts` (`DEV = false`) are both built. `@heliumui/core/env` picks one through the `development` export condition (TDD §5). Both export `DEV: boolean`, so the types are the same whichever file resolves.

TDD §7 has `UiElement` import `./env.js`. A relative import does not go through export conditions, so with one module per file the condition would never apply. Core's own modules import `#env` instead, a [subpath import](https://nodejs.org/api/packages.html#subpath-imports) in `package.json` `imports` with the same conditions. Vite keeps `#env` external, so the consumer's bundler chooses: dev servers and Vitest take `development`, production builds take `default`. In the repo:

- `tsconfig.json` maps `#env` to `src/env.dev.ts` with `paths`, and `tsconfig.build.json` maps it to `src/env.prod.ts`. `DEV` is used only in function bodies, so the declarations never mention `#env`.
- The root Vitest config aliases `#env` to `src/env.dev.ts`.
- `check-deps` treats `#…` specifiers as the package's own modules.

Components (later) import `DEV` from `@heliumui/core/env`, as the TDD shows.

### Registration (`@heliumui/core/define`)

`define(tag, ctor)` and the version registry follow TDD §13 and ADR-004, with three decisions the TDD leaves open:

- **`defineWithPrefix` takes a record, not an array.** TDD §13 and ADR-004 show `defineWithPrefix('acme', [UiButton, UiInput])`. An array gives no reliable tag name: class names change when a consumer minifies, and the component pattern (TDD §8) has no static tag property. The call is `defineWithPrefix('acme', { button: UiButton, input: UiInput })`, which defines `<acme-button>` and `<acme-input>` as empty subclasses. Calling it again with the same classes does nothing, and an invalid prefix throws a `TypeError`. If a static `tag` is ever added to components, an array overload can be added without breaking this.
- **Warn once per tag.** The TDD warns whenever a different constructor claims a tag. `define()` warns once per tag, as the TDD's prose ("warns once") and ADR-004 say.
- **No registry, no work.** Where `globalThis.customElements` does not exist (plain Node), `define()` and `defineWithPrefix()` return without doing anything, so importing a `define.ts` during SSR does not throw.

Every `define()` call adds `ctor.version` to `globalThis[Symbol.for('heliumui.ui.versions')]` (a `Set`), including calls that are ignored, so the set shows every copy of the library that loaded. The symbol is exported as `VERSION_REGISTRY`.

### Scoped registries

Spike S3 ([report](../spikes/s3-scoped-registries.md)) confirmed that components defined only in a scoped `CustomElementRegistry` work, including forms and the Popover API. `define()` and `defineWithPrefix()` always use the global registry; for a scoped one, call `registry.define('ui-button', class extends UiButton {})` with the class-only entry (`@heliumui/ui/button/class`).

What decides the registry is how the element is created. Markup parsed into the scoped shadow root (`innerHTML`, `setHTMLUnsafe`) and `document.createElement(tag, { customElementRegistry })` use the scoped registry. `document.createElement(tag)` and `document.importNode()` (Lit's default template cloning, and most frameworks) use the global one, so the element stays undefined. With Lit, pass `creationScope: { importNode: (node, deep) => document.importNode(node, { selfOnly: !deep, customElementRegistry }) }` in the render options, or use `@lit-labs/scoped-registry-mixin`. Put this in the micro-frontend guide when the docs site gets one.

## Dependency rules

`pnpm lint` runs [`tools/check-deps`](../../tools/check-deps) over every workspace package. It enforces TDD §4:

| Rule id | Rule |
| --- | --- |
| `core-only-lit` | `@heliumui/core` has only `lit` in `dependencies`, no peer or optional dependencies, and its shipped code (`src/`, excluding tests and stories) imports only `lit` |
| `ui-dependencies` | `@heliumui/ui` has `lit` and `@heliumui/core` in `dependencies`; `@heliumui/tokens` and `@heliumui/icons` only as `peerDependencies`; shipped code imports nothing else |
| `adapter-dependencies` | `@heliumui/react`, `@heliumui/angular` and `@heliumui/vue` list `@heliumui/ui` in `dependencies`, and `react`, `@angular/core` or `vue` in `peerDependencies` (never `dependencies`) |
| `no-apps-or-tools` | No package depends on or imports an `apps/*` package. `packages/*` and `apps/*` do not depend on or import `tools/*`, except `test-utils` (`tools/test`) as a `devDependency` imported from dev files ([testing.md](testing.md#dependency-rule-exception)). `tools/*` may use other tools |
| `no-relative-cross-package` | Code in `packages/*` does not reach into another package with a relative path; import it by name |
| `no-cycles` | No dependency cycles between workspace packages, across all dependency fields, including a package listing itself |

Run it alone with `pnpm lint:deps`. Imports are found with a regular-expression scan, not a parser, so an import built from a template literal is not seen.

Apps and tools are private and unscoped (`docs`, `playground-react`, `check-deps`), as in TDD §24's ignore list. Only published packages use the `@heliumui/` scope, because the Changesets fixed group matches `@heliumui/*` (see [releasing.md](releasing.md)).
