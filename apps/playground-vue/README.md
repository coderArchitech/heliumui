# playground-vue

Vue playground for [`@heliumui/vue`](../../packages/vue) (TDD §15, §21). Private workspace package, not published. It renders the shared e2e scenario [`/scenarios/pilot-form`](../../e2e/README.md#the-scenario-contract) (`src/PilotForm.vue`: `v-model` on `UiInput` and `UiCheckbox`, a raw `<ui-button>`, native form submit) in two builds:

| Build | Output | e2e project | Port |
| --- | --- | --- | --- |
| Vite | `dist/` | `vue` | 4206 |
| Nuxt 4 (SSR) | `.output/` | `nuxt` | 4207 |

## Run

From the repository root:

```sh
pnpm --filter playground-vue dev          # Vite dev server, http://localhost:4206/scenarios/pilot-form
pnpm --filter playground-vue dev:nuxt     # Nuxt dev server, http://localhost:4207/scenarios/pilot-form

pnpm turbo run build --filter=playground-vue...   # vue-tsc, Vite and Nuxt builds
pnpm e2e --project=vue --project=nuxt
```

Run `pnpm build` once first so `@heliumui/vue` has a `dist/`. More: [docs/contributing/testing.md](../../docs/contributing/testing.md#cross-framework-e2e-playwright).
