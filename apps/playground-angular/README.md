# playground-angular

Angular 21 playground for [`@heliumui/angular`](../../packages/angular) (TDD §15, §21). Private workspace package, not published. It renders the shared e2e scenarios [`/scenarios/pilot-form`](../../e2e/README.md#the-scenario-contract) (`src/app/pilot-form.ts`: `ui-input` with Reactive Forms, `ui-checkbox` with `ngModel`, OnPush, `ngNativeValidate`) and [`/scenarios/settings-form`](../../e2e/README.md#scenariossettings-form) (`src/app/settings-form.ts`: `ui-textarea`, `ui-checkbox-group` and `ui-radio-group` with Reactive Forms, `ui-switch` with `ngModel`, `ngNoForm`, native reset) in two builds:

| Build | Output | e2e project | Port |
| --- | --- | --- | --- |
| Zoneless (default) | `dist/zoneless` | `angular-zoneless` | 4204 |
| Zone.js (`ng build --configuration zone`) | `dist/zone` | `angular` | 4205 |

## Run

From the repository root:

```sh
pnpm --filter playground-angular dev      # ng serve, http://localhost:4204/scenarios/pilot-form

pnpm turbo run build --filter=playground-angular...   # both production builds
pnpm --filter playground-angular serve    # serve dist/zoneless as the e2e suite does (serve:zone for dist/zone)
pnpm e2e --project=angular --project=angular-zoneless
```

Run `pnpm build` once first so `@heliumui/angular` has a `dist/`. The build also type-checks the templates (`strictTemplates`). More: [docs/contributing/testing.md](../../docs/contributing/testing.md#cross-framework-e2e-playwright).
