# Docs site (Storybook, `apps/docs`)

`apps/docs` is the documentation site: Storybook 10 on `@storybook/web-components-vite` (TDD §22, task P0-40). It is a private workspace package named `docs`.

| Path | What |
| --- | --- |
| `.storybook/main.ts` | Story globs, addons (`addon-docs`, `addon-a11y`, `addon-vitest`), `public/` as static dir, telemetry off |
| `.storybook/preview.ts` | Manifest for args (`setCustomElementsManifest`), `@heliumui/tokens/all.css`, `@heliumui/ui/styles/global.css`, toolbar globals, a11y as errors |
| `.storybook/preview.css` | The canvas background, text colour and font follow the theme tokens |
| `docs/*.mdx` | Component pages (`docs/<dir>.mdx`, one per component directory) and `introduction.mdx` |
| `docs/foundations/*.mdx` | Foundations pages (Tokens) |
| `blocks/` | Custom doc blocks (React, used from MDX) and their pure helpers in `blocks/lib/` |
| `scripts/check-mdx.ts` | MDX completeness check (part of `lint`) |
| `scripts/size-report.ts` | Writes `size-report.json` for `<SizeBadge>` before `storybook build` |
| `stories/*.stories.ts` | Stories that belong to no component (foundations, later pattern recipes P2-38) |
| `public/` | Static files (favicon) |

Component stories live next to the component: `packages/components/src/<name>/<name>.stories.ts`. Write them with the `storybook-stories` skill.

## Commands

| Command | What |
| --- | --- |
| `pnpm dev` | Storybook dev server on `localhost:6006` (builds and codegens dependencies first) |
| `pnpm turbo run build-storybook --filter=docs` | Static build in `apps/docs/storybook-static` |
| `pnpm vitest --project=storybook` | Every story as a test in Chromium: renders, `play` passes, no axe violations |
| `STORYBOOK_THEME=dark pnpm vitest run --project=storybook` | The same in another theme (CI runs light, dark and high-contrast) |
| `pnpm --filter docs test` | The storybook project, from the package |

## Doc blocks

Import from `../blocks` in a component page (`../../blocks` from `docs/foundations/`).

| Block | Props | Renders | Data |
| --- | --- | --- | --- |
| `<StatusBadge tag>` | `tag` | Experimental / Beta / Stable badge | `@status`, `@since` in the manifest |
| `<SizeBadge tag>` | `tag` | `Size: <tier>` plus the measured size and an over-budget marker when a report exists | `@size` in the manifest; `apps/docs/size-report.json` (`size-limit --json`, entry `<tag> (incremental, <tier>)`) |
| `<ApiTables tag>` | `tag` | Properties, attributes, events, slots, CSS parts, CSS custom properties, custom states, methods, and the `@model` pair; empty tables are left out | Manifest |
| `<KeyboardTable tag \| map>` | `tag` (manifest `keyboardMap`) or `map` (the exported map) | Keys and actions | The exported keyboard map (TDD §12) |
| `<FrameworkTabs tag>` | `tag`, optional `of` (story; default the page's primary story), `args`, `content` | HTML, React, Angular and Vue code for the story's args, as an APG tabs widget (arrow keys, Home, End) | Story args + manifest (attributes, defaults, `@model`) |
| `<TokenTable>` | `prefix` (dot path, e.g. `color.text`), `tier`, `type`, `caption`, `contrast` | One row per token, one column per theme or density with live swatches and hex, and the lowest contrast ratio per theme | `@heliumui/tokens/tokens.docs.json` |

Code samples follow the adapter shapes in TDD §15: React components from `@heliumui/react` with `useState` for the `@model` pair, Angular tags with `[(ngModel)]`, Vue wrappers with `v-model` for form controls and native tags otherwise. Only args that differ from the manifest default are shown. The logic is in `blocks/lib/*.ts`, unit-tested in the Vitest `node` project.

## MDX completeness check

`pnpm --filter docs lint` runs `node scripts/check-mdx.ts` after ESLint, so it runs in CI `verify` (`turbo run lint --affected`; the docs app depends on `@heliumui/ui`, so a component change makes it affected). It reads `@heliumui/ui/custom-elements.json` and fails when:

- a component directory has no `docs/<dir>.mdx`, or a page with `<Meta of={…}>` matches no component;
- a page lacks `<Meta of>`, `<StatusBadge>`, `<SizeBadge>` or `<SsrBadge>`, or a badge or `<FrameworkTabs>` names an element that is not the page's;
- an element of the page has no `<ApiTables tag>` of its own, or lacks `@status`, `@size` or `@ssr` in its JSDoc (its badge would read "unknown");
- a `##` section from the template is missing or out of order: Overview, Playground, Variants, Framework usage, API, Accessibility, Do and don't, Related components, Changelog;
- Playground or Variants has no `<Canvas>`, Framework usage no `<FrameworkTabs>` (HTML, React, Angular and Vue code), API no `<ApiTables>`;
- Accessibility publishes no key map (NFR-A11Y-1): `<KeyboardTable>` when the component exports a keyboard map, otherwise `<KeyboardTable>` or a `- **Keyboard:**` point saying how native controls (or nothing) take keys;
- (R-11) Overview or Changelog is empty, Accessibility has fewer than two points besides the key map (roles and ARIA, the consumer's responsibilities, NFR-A11Y-10), Do and don't lacks a **Do** or a **Don't**, or Related components names no `ui-*` element or link;
- a page for a `beta` or `stable` component still contains `TODO`. A page with a TODO is a draft: generated pages may keep them while the component is `experimental`, and the R-11 content checks in the previous point wait until the TODOs are gone. The structural checks always apply.

## Toolbar globals

| Global | Values | Applied as |
| --- | --- | --- |
| `theme` | `light`, `dark`, `high-contrast` | `data-ui-theme` on `<html>` |
| `density` | `compact`, `comfortable`, `spacious` | `data-ui-density` on `<html>` |
| `dir` | `ltr`, `rtl` | `dir` on `<html>` |
| `locale` | `en`, the ten translation packs (`de`, `fr`, `es`, `it`, `nl`, `pt`, `ja`, `zh`, `ar`, `he`), `pseudo` | `lang` on `<html>` (`pseudo` is `en-XA`) |

A story can pin one with `globals: { dir: 'rtl' }`. The initial theme comes from the `STORYBOOK_THEME` environment variable when set (Vite exposes `STORYBOOK_*` variables to the preview), which is how CI sweeps themes (TDD §21).

## Accessibility checks

`parameters.a11y.test = 'error'`: an axe violation fails the story's test in the `storybook` project and shows as an error in the a11y panel. Do not turn it off; scope a genuine false positive with `parameters.a11y.config.rules` and a comment linking the issue.

## Compliance documents

`pnpm --filter docs compliance` (`scripts/write-compliance.ts`) regenerates two documents from the manifest and the component sources: [`docs/accessibility/acr-components.md`](../accessibility/acr-components.md), the evidence per component for the [ACR draft](../accessibility/acr-draft.md), and [`docs/figma/parity.md`](../figma/parity.md), the [Figma parity](../figma/README.md) checklist. `pnpm lint` runs it with `--check`, so a component change that alters either fails until you regenerate and commit them. The ACR table never records a criterion as met; that takes the manual passes and the audit.

## Running against a local Chromium

The `storybook` project is Chromium only. On a machine that cannot run `playwright install` (or whose Chromium does not match the pinned Playwright), point it at another build:

```sh
PW_CHROMIUM_PATH=/path/to/chromium pnpm vitest run --project=storybook
```

The variable is read in the root `vitest.config.ts`; CI leaves it unset and uses the Playwright image.

## Deploying (Vercel)

| What | Where | How |
| --- | --- | --- |
| PR previews | Vercel Git integration | Every PR builds `pnpm turbo run build-storybook --filter=docs` and serves `apps/docs/storybook-static`. `ignoreCommand` runs `turbo-ignore --task=build-storybook`, which skips the build when nothing `docs` depends on changed |
| Production | [`.github/workflows/docs-deploy.yml`](../../.github/workflows/docs-deploy.yml) | A reusable workflow (`workflow_call` only) that the release workflow calls after a publish: `vercel pull --environment=production`, `vercel build --prod`, `vercel deploy --prebuilt --prod`. Nothing else deploys production |
| Automatic deploys from `main` and `release/v*` | Off | `git.deploymentEnabled` in `apps/docs/vercel.json` (`main: false`, `release/v*: false`) |
| Versioned docs (previous major) | `docs-deploy.yml` with `environment: docs-vN` | The release workflow deploys `release/vN` to that major's own Vercel project after it publishes ([below](#versioned-docs)) |

`apps/docs/vercel.json` also sets immutable caching for `/assets/*` (hashed file names) and `X-Content-Type-Options` and `Referrer-Policy` on every response.

### One-time setup (people, not code)

These need a Vercel team admin and a GitHub repository admin. Until they are done, PRs get no preview and `docs-deploy.yml` has nothing to deploy to.

1. **Vercel project.** Import `coderArchitech/heliumui` into the team's Vercel account as a new project named `heliumui-docs`. Set **Root Directory** to `apps/docs` (Vercel then reads `apps/docs/vercel.json`; framework preset "Other"), turn on "Include source files outside of the Root Directory", and set the Node.js version to 24.x.
2. **Production branch.** Leave `main` as the production branch; `vercel.json` already stops Git deploys from it. Previews for other branches stay on.
3. **Remote cache.** The same team serves Turborepo's remote cache ([tooling.md](tooling.md#turborepo-remote-cache-vercel)); Vercel builds use it automatically.
4. **GitHub environment `production-docs`.** Create it under Settings → Environments, add required reviewers (the release approvers), restrict it to the `main` branch, and add the secrets `VERCEL_TOKEN` (a token scoped to the team), `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` (from `vercel link` → `.vercel/project.json`, or the project settings).
5. **Release workflow.** R-01's `release.yml` calls `docs-deploy.yml` after a successful publish (snippet at the top of the workflow file). Until then, production is never deployed.
6. **Versioned docs** (FR-DOCS-5): when `release/v1` is created, follow [Versioned docs](#versioned-docs).
7. Check the first preview: open a PR that touches `apps/docs`, confirm the preview URL loads and a PR that touches only `wiki/` is skipped by `turbo-ignore`.

### Versioned docs

FR-DOCS-5 and TDD §22: `latest` is the `heliumui-docs` project, built from `main`; each previous major keeps its docs in a project of its own, built from its `release/vN` branch and served on its own subdomain. The configuration is in the repository (R-11); the projects, domains and environments are created by people when a release branch is cut.

| Piece | Where | What it does |
| --- | --- | --- |
| No Git production deploys | `apps/docs/vercel.json` | `git.deploymentEnabled` turns off Vercel's own deploys from `main` and from every `release/v*` branch, so a major's docs, too, change only when that major publishes |
| Deploy step | `.github/workflows/docs-deploy.yml` | Takes `environment` (default `production-docs`). The job runs in that GitHub environment, whose `VERCEL_PROJECT_ID` secret names the Vercel project, and deploys to it |
| Which project per branch | `.github/workflows/release.yml`, `docs` job | A map from branch to environment: `main` → `production-docs`, `release/v1` → `docs-v1`. A branch that is not in the map publishes no docs (`next` never does) |

When `release/v1` is cut (people, once per major):

1. **Vercel project `heliumui-docs-v1`**: import the same repository with Root Directory `apps/docs`, "Include source files outside of the Root Directory" on, Node.js 24.x, and `release/v1` as its production branch. `apps/docs/vercel.json` on that branch applies unchanged.
2. **Domain**: give it `v1.<docs domain>` (for example `v1.ui.acme.com`); `latest` keeps the bare docs domain. Turn on Deployment Protection here too if the main project has it (FR-DOCS-6).
3. **GitHub environment `docs-v1`**: required reviewers as for `production-docs`, deployment branches limited to `release/v1`, and the secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` (the new project's id).
4. **Release workflow**: the `docs-v1` entry is already in the map; for later majors add `"refs/heads/release/vN":"docs-vN"` to both copies of the map in the `docs` job.
5. **Link the versions**: add the `v1` docs URL to the introduction page on `main` once it is live.

## Differences from TDD §21 and §22

- **No `vitest.setup.ts`.** Since Storybook 10.3, `@storybook/addon-vitest` applies the preview annotations itself; a setup file calling `setProjectAnnotations` switches that off. The root config's storybook project has only the plugin and the Chromium browser.
- **Extra story glob** `apps/docs/stories/**/*.stories.ts` for stories that belong to no component. The `Foundations/Theme` stories there check that the theme, density and direction globals reach the canvas.
- `@storybook/addon-vitest` and `storybook` are also root devDependencies, because the root `vitest.config.ts` imports the plugin.
- `setCustomElementsManifest` is imported from `@storybook/web-components-vite` (it re-exports the renderer), so the docs app does not list `@storybook/web-components` separately.
- `@wc-toolkit/storybook-helpers`' `template(args, slot)` takes the slot as a Lit `TemplateResult`, not a string: `template(a, html\`Save\`)`. The TDD and the `storybook-stories` skill show a string.
- **Size badge data** comes from `scripts/size-report.ts`, run by `build-storybook`, rather than an artifact passed from CI: the docs build (CI and Vercel) measures the same `.size-limit.json` entries. It never fails the build; `pnpm size` enforces budgets. The file is git-ignored.
- **`<TokenTable>` contrast** shows the lowest ratio per theme (with its background and minimum) instead of every pair; `tokens.docs.json` holds up to eight pairs per foreground.
- **`<KeyboardTable>`** takes `tag` (the manifest's `keyboardMap`, as the generator's template uses) as well as the exported map.
- **Production builds keep `define.ts` imports**: stories import a component's source `define.ts`, which `@heliumui/ui`'s `sideEffects` (only `dist/*/define.js`) would let the bundler drop. A small Vite plugin in `main.ts` marks those modules as side-effectful.
- Doc block styles (`blocks/blocks.css`) use plain colours, not tokens: docs pages render in Storybook's own light docs theme. Story canvases use tokens.
- **Vercel**: `vercel.json` lives in `apps/docs` (the project's root directory), so `outputDirectory` is relative to it. `ignoreCommand` pins `turbo-ignore@2.11.13` and passes `--task=build-storybook` (it defaults to `build`, which the docs app does not have). `turbo-ignore` now prints a deprecation notice pointing at `turbo query affected`; it still works, and switching is a one-line change when it stops. The production steps from the TDD's `release.yml` `docs` job live in the reusable `docs-deploy.yml`, with the Vercel CLI pinned (`vercel@67.0.0`) and the token passed from an environment variable.
- `@heliumui/ui` lists `@storybook/web-components-vite`, `@wc-toolkit/storybook-helpers` and `storybook` as devDependencies so its stories type-check.
