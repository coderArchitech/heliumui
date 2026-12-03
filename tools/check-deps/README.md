# check-deps

Enforces the workspace package dependency rules from TDD §4. Private workspace tool, not published; runs directly on Node 24 (type stripping, no build). `pnpm lint` runs it (through `pnpm lint:repo`), so CI does too.

| Rule id | Rule |
| --- | --- |
| `core-only-lit` | `@heliumui/core` depends on and imports only `lit` |
| `ui-dependencies` | `@heliumui/ui` depends on `lit` and `@heliumui/core`; `@heliumui/tokens` and `@heliumui/icons` only as peers |
| `adapter-dependencies` | Adapters depend on `@heliumui/ui` and list their framework as a peer, never a dependency |
| `no-apps-or-tools` | Nothing depends on `apps/*`; packages and apps do not use `tools/*` (except `test-utils` in dev files) |
| `no-relative-cross-package` | No relative imports into another package |
| `no-cycles` | No dependency cycles between workspace packages |

## Run

From the repository root:

```sh
pnpm lint:deps                    # check-deps only
pnpm --filter check-deps test     # node --test suites
```

It prints each violation with its rule id and exits 1. Details: [docs/contributing/packages.md](../../docs/contributing/packages.md#dependency-rules).
