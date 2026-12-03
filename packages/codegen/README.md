# codegen

Private workspace package (not published). It turns the JSDoc in `@heliumui/ui`'s sources into the [Custom Elements Manifest](https://custom-elements-manifest.open-wc.org) and generates everything that depends on it: the exports map, JSX and Svelte types, IDE data, the `:not(:defined)` CSS, size budgets and the React, Angular and Vue adapters (TDD §14, §15).

Never edit a generated file by hand; change the JSDoc or the generator and run `pnpm codegen`.

## Commands (from the repository root)

| Command | What it does |
| --- | --- |
| `pnpm codegen` | Runs `heliumui-codegen` in `@heliumui/ui` and every adapter (Turborepo builds first) |
| `pnpm codegen:check` | Writes nothing; exits 1 if a committed generated file is missing or stale (CI) |
| `pnpm --filter @heliumui/ui codegen` | Manifest and generated files for the components only |
| `pnpm --filter @heliumui/react codegen` | One adapter (`heliumui-codegen --adapter react`; also `angular`, `vue`) |
| `pnpm --filter codegen test` | The package's tests (Vitest `node` project, fixtures in `test/`) |

Both codegen modes exit 1 on any JSDoc completeness problem: a missing `@tag`, `@status`, `@since` or `@size`, an event that is neither `input`/`change` nor `ui-` prefixed, a `FormAssociated` control without a valid `@model`, or a class, public member, attribute, event, slot, CSS part, CSS property or CSS state without a description.

## CLI

```text
heliumui-codegen [--check] [--package <dir>] [--adapter react|angular|vue]
```

Runs on Node 24 type stripping (no build step). Without `--adapter` it analyses the package in `--package` (default: the current directory) and writes `custom-elements.json` and the generated files; with `--adapter` it generates that framework's wrappers from `@heliumui/ui/custom-elements.json`.

## Exports

| Import | What it is |
| --- | --- |
| `codegen` | `run()`, `runAdapter()` and the generator functions (`src/index.ts`) |
| `codegen/minify-css` | The Vite plugin that minifies Lit `css` literals in the library and CDN builds |

## Layout

| Path | What |
| --- | --- |
| `src/analyze.ts`, `src/heliumui-tags-plugin.ts` | Analyzer runner and the plugin for `@status`, `@since`, `@size`, `@model`, `@reserve` and keyboard maps |
| `src/completeness.ts` | JSDoc completeness check |
| `src/generators.ts`, `src/components.ts` | Exports map, global CSS, Svelte types, size-limit entries |
| `src/adapters/` | React, Angular and Vue generators |
| `src/run.ts`, `src/cli.ts` | Write and check modes, CLI |

Full description of the outputs and the differences from the TDD: [docs/contributing/codegen.md](../../docs/contributing/codegen.md) and [docs/contributing/adapters.md](../../docs/contributing/adapters.md).

## License

MIT
