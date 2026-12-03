# docs

The heliumui documentation site: Storybook 10 on `@storybook/web-components-vite` (TDD §22). Private workspace package, not published.

It holds one MDX page per component (`docs/<name>.mdx`), the foundations pages (tokens), custom doc blocks (`blocks/`: status and size badges, API tables generated from the Custom Elements Manifest, keyboard tables, HTML/React/Angular/Vue code tabs, token tables) and an MDX completeness check. Component stories live next to each component in `packages/components/src/<name>/<name>.stories.ts`.

## Run

From the repository root, after `pnpm install`:

| Command | What it does |
| --- | --- |
| `pnpm dev` | Builds what the docs depend on, then Storybook dev server on http://localhost:6006 |
| `pnpm turbo run build-storybook --filter=docs` | Static build in `apps/docs/storybook-static` |
| `pnpm vitest run --project=storybook` | Every story as a test in Chromium: renders, `play` functions, axe (violations fail) |
| `STORYBOOK_THEME=dark pnpm vitest run --project=storybook` | The same in another theme (`light`, `dark`, `high-contrast`) |
| `pnpm --filter docs lint` | ESLint and the MDX completeness check |

The toolbar switches theme, density, direction (LTR/RTL) and locale (including a pseudo-locale). PR previews and production deploys go to Vercel once the project is set up; see [docs/contributing/docs-site.md](../../docs/contributing/docs-site.md), which also covers the doc blocks and every deviation from the TDD.
