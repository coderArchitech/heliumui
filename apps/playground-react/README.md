# playground-react

React playground for [`@heliumui/react`](../../packages/react) (TDD §15, §21). Private workspace package, not published. It renders the shared e2e scenarios [`/scenarios/pilot-form`](../../e2e/README.md#the-scenario-contract) (`src/PilotForm.tsx`: controlled `Input` and `Checkbox`, `Button` events, native form submit) and [`/scenarios/settings-form`](../../e2e/README.md#scenariossettings-form) (`src/SettingsForm.tsx`: controlled `Textarea`, `CheckboxGroup`, `Switch` and `RadioGroup`, native submit and reset) in three builds:

| Build | Output | e2e project | Port |
| --- | --- | --- | --- |
| Vite, React 19 | `dist/react19` | `react19` | 4201 |
| Vite, React 18 (`vite build --mode react18`, aliasing the `react18`/`react-dom18` packages) | `dist/react18` | `react18` | 4202 |
| Next.js App Router | `.next/` | `next` | 4203 |

## Run

From the repository root:

```sh
pnpm --filter playground-react dev        # Vite dev server, http://localhost:4201/scenarios/pilot-form
pnpm --filter playground-react dev:next   # Next.js dev server, http://localhost:4203/scenarios/pilot-form

pnpm turbo run build --filter=playground-react...   # all three production builds
pnpm e2e --project=react19 --project=react18 --project=next
```

The dev servers use the workspace packages (`workspace:*`); run `pnpm build` once first so `@heliumui/ui` and `@heliumui/react` have a `dist/`. More: [docs/contributing/testing.md](../../docs/contributing/testing.md#cross-framework-e2e-playwright).
