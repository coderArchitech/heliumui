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
    "emitDeclarationOnly": true
  },
  "include": ["src"],
  "exclude": ["src/**/*.test.ts", "src/**/*.stories.ts"],
  "references": [{ "path": "../core/tsconfig.build.json" }]
}
```

- `references` lists the `tsconfig.build.json` of every workspace package this one imports, so `tsc -b` builds them in dependency order.
- Vite emits the JavaScript (P0-18). `tsc` only emits declarations, which is why the build config uses `emitDeclarationOnly`.
- Add the package's `tsconfig.build.json` to the `references` list in the root [`tsconfig.json`](../../tsconfig.json). The root file is a solution file only: `"files": []`, no compiler options.
- Tool packages under `tools/` run directly on Node 24 (type stripping), have no build step and are not referenced from the root. Their `tsconfig.json` uses `module: NodeNext`, `allowImportingTsExtensions`, `erasableSyntaxOnly` and `noEmit`, as in [`tools/check-deps`](../../tools/check-deps/tsconfig.json).

## Scripts each package defines

Turborepo runs a task only in packages that define a script of that name (TDD §4).

| Script | Typical command |
| --- | --- |
| `build` | `vite build && tsc -p tsconfig.build.json` |
| `codegen` | Manifest and generated files (P0-33) |
| `typecheck` | `tsc -p tsconfig.json` |
| `lint` | `eslint . && stylelint "src/**/*.styles.ts" --allow-empty-input` |
| `test` | `vitest run` (or `node --test` for tool packages) |
| `dev` | Watch mode |

ESLint, Stylelint and Prettier are installed once at the root; packages do not add them as dependencies. ESLint and Stylelint find the root config by walking up from the package directory.

Turborepo's `test` task declares `coverage/**` as outputs. A package that writes no coverage adds a `turbo.json` with `"extends": ["//"]` and `"test": { "outputs": [] }`, as `tools/check-deps` does.

## Dependency rules

`pnpm lint` runs [`tools/check-deps`](../../tools/check-deps) over every workspace package. It enforces TDD §4:

| Rule id | Rule |
| --- | --- |
| `core-only-lit` | `@heliumui/core` has only `lit` in `dependencies`, no peer or optional dependencies, and its shipped code (`src/`, excluding tests and stories) imports only `lit` |
| `ui-dependencies` | `@heliumui/ui` has `lit` and `@heliumui/core` in `dependencies`; `@heliumui/tokens` and `@heliumui/icons` only as `peerDependencies`; shipped code imports nothing else |
| `adapter-dependencies` | `@heliumui/react`, `@heliumui/angular` and `@heliumui/vue` list `@heliumui/ui` in `dependencies`, and `react`, `@angular/core` or `vue` in `peerDependencies` (never `dependencies`) |
| `no-apps-or-tools` | No package depends on or imports an `apps/*` package. `packages/*` and `apps/*` do not depend on or import `tools/*`. `tools/*` may use other tools |
| `no-relative-cross-package` | Code in `packages/*` does not reach into another package with a relative path; import it by name |
| `no-cycles` | No dependency cycles between workspace packages, across all dependency fields, including a package listing itself |

Run it alone with `pnpm lint:deps`. Imports are found with a regular-expression scan, not a parser, so an import built from a template literal is not seen.

Apps and tools are private and unscoped (`docs`, `playground-react`, `check-deps`), as in TDD §24's ignore list. Only published packages use the `@heliumui/` scope, because the Changesets fixed group matches `@heliumui/*` (see [releasing.md](releasing.md)).
