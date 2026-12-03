# Contributing to heliumui

Thanks for helping. This file covers the workflow; the detailed guides live in [docs/contributing](docs/contributing) and are linked from each step rather than repeated here. The workflow comes from TDD §27 ([technical design](wiki/TDD%20Lightweight%20Framework-Agnostic%20Component%20Library.md)); requirements and the Definition of Done come from the [PRD](wiki/PRD%20Lightweight%20Framework-Agnostic%20Component%20Library.md).

By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems privately ([SECURITY.md](SECURITY.md)), not in issues or pull requests.

## Local setup

Requirements: Node.js 24 (`.nvmrc`) and pnpm 10 through Corepack (pinned in `packageManager`).

```sh
git clone https://github.com/coderArchitech/heliumui.git
cd heliumui
corepack enable pnpm
pnpm install
pnpm build
pnpm dev                                          # Storybook on http://localhost:6006
pnpm exec playwright install chromium firefox webkit   # once, for browser tests
```

Corepack bundled with Node 20 (0.29) fails with `Cannot find matching keyid`; use Node 24. Turborepo's remote cache is optional; without credentials the local cache is used ([tooling.md](docs/contributing/tooling.md#turborepo-remote-cache-vercel)).

Before you push, run what your change touches:

```sh
pnpm build
pnpm codegen && git status        # generated files must be committed
pnpm lint
pnpm test                         # or the fast loop: pnpm vitest --project=browser --browser=chromium <path>
pnpm size
```

## Workflow

1. **Pick a task.** Work is tracked in [wiki/Task.md](wiki/Task.md). Check that the task's "Depends on" tasks are `DONE`, set it to `IN-PROGRESS`, and to `DONE` (with a short note and updated Progress counts) when its criteria are met.
2. **RFC for new components and breaking changes.** Open a GitHub Discussion from the RFC template ([`.github/DISCUSSION_TEMPLATE/rfc.yml`](.github/DISCUSSION_TEMPLATE/rfc.yml)): problem, API proposal (props, events, slots, parts, CSS custom properties), keyboard map, accessibility notes, size tier, alternatives. The core team, Design and Accessibility approve it before code beyond a skeleton is written. **The RFC process is not fully in place yet:** the `rfc` Discussion category has not been created and the reviewer teams in `.github/CODEOWNERS` are placeholders, so who approves an RFC is still to be decided. Until then, put the API proposal in the issue or PR and ask a maintainer. A new runtime dependency also needs an RFC and a size review.
3. **Build.** Short-lived branch from `main`. Follow the [Component API standard](wiki/PRD%20Lightweight%20Framework-Agnostic%20Component%20Library.md) and the reference components ([reference-components.md](docs/contributing/reference-components.md)). New components start as `@status experimental`, become `beta` once hardened, and `stable` after one minor release with no API changes.
4. **Record decisions.** A decision that changes the TDD gets a new ADR in [docs/adr](docs/adr/README.md), and the TDD is updated in the same PR.
5. **Changeset.** Run `pnpm changeset`, pick the bump and write the summary for consumers ("`ui-select` now supports option groups"), not for maintainers. Docs-only or test-only PRs add an empty one: `pnpm changeset --empty`. See [releasing.md](docs/contributing/releasing.md).
6. **Pull request.** The title follows [Conventional Commits](https://www.conventionalcommits.org) (`feat(select): add option groups`, `fix(input): …`, `docs: …`); commitlint checks it, and PRs are squash-merged with the title as the commit message. Fill in the [PR template](.github/pull_request_template.md): its review checklist, Component API standard, accessibility, forms and overlays, and Definition of Done sections. Leave a box unticked and say why rather than ticking something you did not verify, and paste the checks you ran.

## CI gates

Every job in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) is a required check ([ci.md](docs/contributing/ci.md)):

| Check | What fails it |
| --- | --- |
| `pr-title` | PR title not in Conventional Commits form |
| `verify` | Build, lint, type checks, dependency rules, Prettier, stale generated files (`pnpm codegen:check`), missing changeset, node tests, tokens contrast check |
| `browser-tests` | Vitest browser tests in Chromium, Firefox and WebKit |
| `stories` | A story that fails to render, a failing `play` function, or an axe violation, in light, dark or high contrast |
| `e2e-frameworks` | Playwright specs against the React, Next.js, Angular, Vue, Nuxt and plain-HTML playgrounds |
| `quality-gates` | Size budgets (`pnpm size`); render benchmarks more than 5% slower than the base branch; the competitor comparison showing a heliumui regression against the base (brotli size more than 1% larger, or render more than 5% slower and statistically significant) |

**Performance regressions.** If a size or speed regression is intended, add the `perf-regression-accepted` label to the PR, explain why in the description, and re-run the `quality-gates` job. The label turns the benchmark and comparison failures into a report; size budgets still apply. Method and numbers: [benchmarks.md](docs/contributing/benchmarks.md).

Not blocking yet: merged coverage (target 90% lines, 85% branches) and the API diff (`pnpm api-diff`), which only reports until task R-08.

## Adding a component

```sh
pnpm new:component date-picker                                   # prompts for the summary and size tier
pnpm new:component date-picker "Lets people pick a date." medium # no prompts
```

This writes the class, styles, `define.ts`, a browser test, a story and the MDX docs page, then runs `pnpm codegen` to add the exports entries and the size budget ([new-component.md](docs/contributing/new-component.md)). Then:

- Implement the approved API following the reference pattern ([reference-components.md](docs/contributing/reference-components.md), [core.md](docs/contributing/core.md)). Rules that are never broken: no nested custom elements in templates; `lit` is the only runtime dependency; events fire on user interaction only; tokens and logical CSS properties only, with a `forced-colors` block; complete JSDoc (the manifest, adapters, types and docs are generated from it); SSR-safe imports; stay within the `@size` tier.
- Tests: [testing.md](docs/contributing/testing.md). Stories and docs page: [docs-site.md](docs/contributing/docs-site.md). Adapters are regenerated by `pnpm codegen` ([adapters.md](docs/contributing/adapters.md)); add the playground scenario and e2e spec for forms, overlays or adapter behaviour ([e2e/README.md](e2e/README.md)).
- Add the component to the competitor comparison when it lands ([benchmarks.md](docs/contributing/benchmarks.md#competitor-comparison)).
- Never edit generated files by hand; run `pnpm codegen`.

## Definition of Done (per component)

From the PRD; the same list is in the PR template. Items that need people (screen-reader passes, sign-offs) stay open in the PR until they are done.

- RFC or API proposal approved: props, events, slots, parts, CSS custom properties
- Follows the Component API standard; JSDoc complete, so the manifest and API tables are complete
- Styles use tokens only; correct in light, dark and high contrast, and in all three densities
- Form-associated with validation and reset (input components)
- Keyboard support matches the APG pattern; focus management verified
- 0 axe violations in all stories; manual check with NVDA and VoiceOver at minimum
- RTL verified; all built-in strings translatable
- Unit and interaction tests at 90% line coverage or more (85% branches), passing in Chromium, Firefox and WebKit
- Visual baselines for every variant, state and theme
- Within its size budget, with a size-limit entry
- SSR-safe import; SSR level documented
- Verified in the React, Angular and Vue playgrounds, including forms binding
- Storybook docs page complete, with HTML, React, Angular and Vue examples
- Changeset added
- Design sign-off (matches Figma) and accessibility sign-off

## Other contributions

- **Bugs:** open an issue with a minimal reproduction (plain HTML if possible), the browser and version, and the framework if one is involved.
- **Docs:** contributor docs are Markdown in `docs/`; component docs are the MDX pages in `apps/docs/docs/`. Markdown is not reformatted by Prettier (compact `| --- |` tables are the house style).
- **Packages and tooling:** [packages.md](docs/contributing/packages.md) (layout, scripts, dependency rules), [codegen.md](docs/contributing/codegen.md), [tooling.md](docs/contributing/tooling.md).

## License

Contributions are licensed under the [MIT License](LICENSE).
