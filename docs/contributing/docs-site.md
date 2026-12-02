# Docs site (Storybook, `apps/docs`)

`apps/docs` is the documentation site: Storybook 10 on `@storybook/web-components-vite` (TDD §22, task P0-40). It is a private workspace package named `docs`.

| Path | What |
| --- | --- |
| `.storybook/main.ts` | Story globs, addons (`addon-docs`, `addon-a11y`, `addon-vitest`), `public/` as static dir, telemetry off |
| `.storybook/preview.ts` | Manifest for args (`setCustomElementsManifest`), `@heliumui/tokens/all.css`, `@heliumui/ui/styles/global.css`, toolbar globals, a11y as errors |
| `.storybook/preview.css` | The canvas background, text colour and font follow the theme tokens |
| `docs/*.mdx` | Docs pages: one per component, plus foundations pages |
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
- `@heliumui/ui` lists `@storybook/web-components-vite`, `@wc-toolkit/storybook-helpers` and `storybook` as devDependencies so its stories type-check.
