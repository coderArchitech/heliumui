# Release candidate and v1.0 GA runbook

The steps from "every task is done" to `@heliumui/*@1.0.0` on `latest` (task R-12, TDD §24 and §28). It builds on [releasing.md](releasing.md) (Changesets, `release.yml`, dist-tags) and [docs-site.md](docs-site.md#versioned-docs) (versioned docs). Every command below exists in this repository; the ones marked _read-only_ change nothing and can be run at any time.

Who does what: **engineer** steps are code and pull requests; **maintainer** steps need repository, npm or Vercel admin rights; **owner** steps are product decisions or sign-offs.

## 0. Entry criteria

Start the RC only when all of these hold. `pnpm release:readiness` (_read-only_, [`tools/release/src/readiness.ts`](../../tools/release/src/readiness.ts)) checks the ones the repository can verify and exits 1 when one fails; `--full` also runs `pnpm codegen:check` and `pnpm size`, `--since <ref>` changes the base for the changeset check (default `origin/main`).

| Criterion | Checked by | Who |
| --- | --- | --- |
| Every task in [`wiki/Task.md`](../../wiki/Task.md) is `DONE` except R-12 (this one), R-09, P0-02 and P1-32 (they need people; see below) | `pnpm release:readiness` | engineer |
| No package changed without a changeset since the base branch | `pnpm release:readiness` (`pnpm changeset status --since=origin/main`) | engineer |
| Every element has `@status`; the elements still `experimental` or `beta` are listed | `pnpm release:readiness` (from `packages/components/custom-elements.json`) | engineer |
| Generated files are current and the size budgets pass | `pnpm release:readiness --full`, or `pnpm codegen:check` and `pnpm size` after `pnpm build` | engineer |
| `pnpm build`, `pnpm lint`, `pnpm test` and CI (Chromium, Firefox, WebKit, the three Storybook themes, e2e playgrounds) green on `main` | CI | engineer |
| R-09: the external audit is done and every finding is fixed or accepted in writing. Start from [the internal pre-audit](../accessibility/pre-audit-2026-12.md) | people | owner, accessibility lead |
| R-10 sign-off: `grid-100k-scroll` re-run on a machine with GPU raster, and `render-1000-buttons` measured on reference hardware with its budget settled ([benchmarks.md](benchmarks.md#r-10-performance-pass-2026-12-15)) | people | engineer on that hardware, owner |
| P0-02: product sign-off on PRD deltas D1–D7 | people | owner |
| The [maintainer setup](releasing.md#what-maintainers-configure) is done: `npm-release` environment, a trusted publisher per `@heliumui/*` package, and the **first publish of each package name** by a person (trusted publishing only works for names that exist; [S5 report](../spikes/s5-trusted-publishing.md)) | people | maintainer |

P1-32 (pilot app integration) is not an entry criterion: the pilot app runs on the RC during the soak (step 2).

```sh
pnpm release:readiness            # read-only; exit 1 when a verifiable criterion fails
pnpm release:readiness --full     # also pnpm codegen:check and pnpm size (run pnpm build first)
```

## 1. Enter pre mode on `next` (engineer, then maintainer approves the publish)

All packages are still `0.0.0` and the pending changesets ask for `minor`, so a plain `changeset version` would give `0.1.0`. Add one `major` changeset first; while the version is `0.x`, Changesets turns `major` into `1.0.0`. The `fixed` group (`@heliumui/*`) carries the bump to every package.

```sh
git switch -c next main
pnpm changeset --major @heliumui/ui -m "First stable release: v1.0.0."
pnpm changeset pre enter rc        # writes .changeset/pre.json (mode "pre", tag "rc")
git add .changeset && git commit -m "chore(release): enter rc pre mode"
pnpm changeset status              # read-only: every @heliumui/* package bumps to major
git push -u origin next            # people: pushing starts release.yml on next
```

What happens on `next`:

- `release.yml` runs on every push to `next`. Its `version` job opens a **"chore: version packages"** PR against `next` with versions `1.0.0-rc.0`. Merging that PR starts the `publish` job, which waits for a maintainer's approval in the `npm-release` environment and then runs `pnpm release`.
- **Dist-tag:** `tools/release` takes the dist-tag from the first prerelease identifier, so `1.0.0-rc.N` is published under **`rc`**, not `next` (check: `node -e 'import("./tools/release/src/channel.ts").then(m => console.log(m.distTag("1.0.0-rc.0", "next")))'` prints `rc`). `latest` and `next` are not touched. Install the RC with `npm install @heliumui/ui@rc`. This differs from the TDD §24 channel table, which shows `pre enter next`; `-next.N` versions would go to `next`, and the RC uses its own tag so that `next` stays free for later prereleases.
- **Docs:** `next` is not in the `docs` job's branch map, so no docs are deployed for the RC; the production docs keep showing `main`. Reviewers use the Storybook preview of the PR (Vercel preview) or `pnpm dev`.
- Every later version PR merged on `next` bumps the counter: `1.0.0-rc.1`, `1.0.0-rc.2`, …
- Do not merge `next` into `main` while `.changeset/pre.json` says `"mode": "pre"`.

## 2. RC soak

- **Pilot app (P1-32).** The pilot app installs `@heliumui/*@rc` (all packages at the same version; adapters included) and runs in its own staging environment for the soak. The pilot team files issues with the `rc` label.
- **Length.** At least two weeks from the first RC, and at least five working days after the last RC that fixed a blocker.
- **Where fixes go.** Pull requests for RC fixes target `next`, each with a `patch` changeset; a merged version PR publishes the next `1.0.0-rc.N`. Feature work waits for `main` after GA.
- **Bug bar.** Only these block GA and get fixed during the RC:

  | Blocks GA | Does not block GA (goes to 1.0.x or 1.x) |
  | --- | --- |
  | WCAG 2.2 A or AA failure in a component (audit or pilot) | Cosmetic issues with a workaround |
  | Crash, data loss, or a form value that is wrong or not submitted | Missing features and new options |
  | Regression from the previous RC | Docs wording |
  | Public API that must change before it is frozen (a `major` after GA) | Performance within its budget |
  | Size or benchmark budget failure | Issues in `experimental` components that have a workaround (the owner decides) |
  | Security issue (SECURITY.md) | |

- **Exit criteria.** No open GA blocker; the pilot app signed off by its team (closes P1-32); R-09 closed; CI green on `next`; `pnpm release:readiness --full` passes.

## 3. Promote components (engineer, owner signs off)

`@status` moves `experimental` → `beta` → `stable` per component when its [Definition of Done](../../wiki/PRD%20Lightweight%20Framework-Agnostic%20Component%20Library.md#definition-of-done-per-component) is met. Before GA, promote every `beta` component whose Definition of Done is complete to `stable`:

1. Confirm the open DoD items in its Task.md row are done: design and accessibility sign-off, the NVDA and VoiceOver pass, Firefox and WebKit runs, visual baselines.
2. Change `@status beta` to `@status stable` in the component's JSDoc header (`packages/components/src/<name>/<name>.ts`).
3. `pnpm codegen` (manifest, docs badge, ACR evidence via `pnpm --filter docs compliance`), then `pnpm lint` (the docs page check requires a complete page for every element that is not `experimental`).
4. Add a `patch` changeset ("`ui-button` is now stable"); `pnpm api-diff` treats a `@status` change as a patch.

**Current status of every element**, generated on 2026-12-16 from the manifest by `pnpm codegen && pnpm release:readiness` (regenerate it rather than editing it):

```text
Elements: 75 (0 stable)
  experimental (72): ui-accordion, ui-alert, ui-app-shell, ui-avatar, ui-avatar-group, ui-badge, ui-breadcrumb-item, ui-breadcrumbs, ui-button-group, ui-calendar, ui-card, ui-checkbox-group, ui-combobox, ui-data-grid, ui-date-picker, ui-date-range-picker, ui-description-list, ui-details, ui-dialog, ui-divider, ui-drawer, ui-empty-state, ui-field, ui-file-upload, ui-format-date, ui-format-number, ui-grid, ui-icon, ui-icon-button, ui-link, ui-list, ui-menu, ui-menu-group, ui-menu-item, ui-multi-select, ui-number-input, ui-option, ui-option-group, ui-pagination, ui-popover, ui-progress, ui-radio, ui-radio-group, ui-relative-time, ui-segment, ui-segmented-control, ui-select, ui-side-nav, ui-side-nav-group, ui-side-nav-item, ui-skeleton, ui-spinner, ui-split-button, ui-stack, ui-stat, ui-step, ui-stepper, ui-switch, ui-tab, ui-tab-panel, ui-table, ui-tabs, ui-tag, ui-textarea, ui-theme, ui-toast, ui-toast-region, ui-tooltip, ui-tree, ui-tree-item, ui-virtual-list, ui-visually-hidden
  beta (3): ui-button, ui-checkbox, ui-input
```

The three `beta` pilots (P0-45) still need design and accessibility sign-off, the NVDA/VoiceOver pass, Firefox/WebKit runs and visual baselines before they can be `stable`. **Decision needed (owner):** 72 elements are `experimental`. Shipping 1.0 with them as `experimental` tells users their API may still change in a minor; the alternative is to move the ones whose DoD people have signed off to `beta` or `stable` during the soak. Record the decision in R-12's Notes.

## 4. Exit pre mode and release 1.0.0 (engineer, maintainer approves)

Exit on a short-lived branch, not on `next` itself: a stable `1.0.0` versioned on `next` would be published from `next`, and `tools/release` sends any stable version from a branch other than `release/vN` to `latest`, bypassing `main`.

```sh
git switch -c chore/exit-rc next
pnpm changeset pre exit            # .changeset/pre.json: mode "exit"
git add .changeset && git commit -m "chore(release): exit rc pre mode"
pnpm changeset status              # read-only: every package bumps to 1.0.0
```

Open a pull request from `chore/exit-rc` into `main` (it carries everything merged on `next`). After it merges, `release.yml` on `main` opens the "chore: version packages" PR with `1.0.0` and the changelog of every changeset. Review the changelog, merge it, and approve the `publish` job: `1.0.0` goes to `latest`, Git tags and GitHub releases with SBOMs are created, and the `docs` job deploys the production docs. Then delete `next` (or reset it to `main` for the next prerelease).

Check after the publish (_read-only_):

```sh
node tools/release/src/cli.ts status   # version=1.0.0, needed=false once every package is on npm
pnpm api-diff                          # now compares against @heliumui/ui@latest (1.0.0)
```

## 5. Cut `release/v1` and the `docs-v1` environment

`release/v1` carries 1.x fixes once `main` moves on to 2.0; pushes to it publish under `v1-lts` and deploy the `docs-v1` project ([docs-site.md](docs-site.md#versioned-docs)). Cut it from the `1.0.0` release commit so the branch, its Vercel project and its environment exist before they are needed; while `main` is still on 1.x, fixes go to `main` and `release/v1` stays idle (a push to it with no pending changesets publishes nothing, because `tools/release status` reports the version as already published).

```sh
git switch -c release/v1 <the 1.0.0 version commit on main>
git push -u origin release/v1          # people
```

People, once (details in [docs-site.md](docs-site.md#versioned-docs)): Vercel project `heliumui-docs-v1` with `release/v1` as its production branch; the `v1.<docs domain>` domain; GitHub environment `docs-v1` (required reviewers, deployment branch `release/v1`, `VERCEL_*` secrets); add `release/v*` to the `npm-release` environment's deployment branches if it is not there. The `docs-v1` entry is already in `release.yml`'s map.

## 6. GA announcement inputs

| Input | Where |
| --- | --- |
| Changelog | The `CHANGELOG.md` of each package from the 1.0.0 version PR; the GitHub releases |
| Head-to-head comparison | Storybook "Benchmarks/Comparison" ([`apps/docs/docs/benchmarks/comparison.mdx`](../../apps/docs/docs/benchmarks/comparison.mdx), R-14), re-run against the released 1.0.0 if components changed during the RC |
| Accessibility conformance report | [`docs/accessibility/acr-draft.md`](../accessibility/acr-draft.md) turned into the VPAT 2.5 report after the external audit (R-09), linked from the docs site |
| Component status | Section 3's generated list, from the 1.0.0 manifest |
| Size and performance | [benchmarks.md](benchmarks.md) headroom table and the R-10 sign-off figures, re-measured on reference hardware |
| Supported browsers and frameworks | PRD "SSR, browser support and compatibility"; the e2e playground matrix |
| Install | `npm install @heliumui/ui` (and the adapter); the CDN snippet with SRI from `cdn/sri.json` |

## Known gaps

- `tools/release` does not refuse a stable version from `next`; step 4 avoids it by exiting pre mode on a branch that merges into `main`.
- The RC is the first publish of every package name; the maintainer setup in step 0 must be done first, or the `publish` job fails at the OIDC exchange.
- No docs are deployed for RC versions; the soak relies on PR previews.
