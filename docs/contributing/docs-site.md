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
- a page lacks `<Meta of>`, `<StatusBadge>` or `<SizeBadge>`;
- a `##` section from the template is missing or out of order: Overview, Playground, Variants, Framework usage, API, Accessibility, Do and don't, Related components, Changelog;
- Playground has no `<Canvas>`, Framework usage no `<FrameworkTabs>`, API no `<ApiTables>`, or Accessibility no `<KeyboardTable>` when the component exports a keyboard map;
- a page for a `beta` or `stable` component still contains `TODO` (generated pages may keep them while the component is `experimental`).

## Toolbar globals

| Global | Values | Applied as |
| --- | --- | --- |
| `theme` | `light`, `dark`, `high-contrast` | `data-ui-theme` on `<html>` |
| `density` | `compact`, `comfortable`, `spacious` | `data-ui-density` on `<html>` |
| `dir` | `ltr`, `rtl` | `dir` on `<html>` |
| `locale` | `en`, `de`, `ar`, `pseudo` | `lang` on `<html>` (`pseudo` is `en-XA`) |

A story can pin one with `globals: { dir: 'rtl' }`. The initial theme comes from the `STORYBOOK_THEME` environment variable when set (Vite exposes `STORYBOOK_*` variables to the preview), which is how CI sweeps themes (TDD §21).

## Accessibility checks

`parameters.a11y.test = 'error'`: an axe violation fails the story's test in the `storybook` project and shows as an error in the a11y panel. Do not turn it off; scope a genuine false positive with `parameters.a11y.config.rules` and a comment linking the issue.

## Running against a local Chromium

The `storybook` project is Chromium only. On a machine that cannot run `playwright install` (or whose Chromium does not match the pinned Playwright), point it at another build:

```sh
PW_CHROMIUM_PATH=/path/to/chromium pnpm vitest run --project=storybook
```

The variable is read in the root `vitest.config.ts`; CI leaves it unset and uses the Playwright image.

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
- `@heliumui/ui` lists `@storybook/web-components-vite`, `@wc-toolkit/storybook-helpers` and `storybook` as devDependencies so its stories type-check.
