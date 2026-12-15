# CI and branch protection

Docs previews and production deploys are not part of this workflow: see [docs-site.md](docs-site.md#deploying-vercel).

Pull-request CI is [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) (TDD §23, task P0-44). It runs on `pull_request` and `merge_group`. Shared setup (pnpm from `packageManager`, Node from `.nvmrc`, pnpm store cache, frozen install) is the composite action [`.github/actions/setup`](../../.github/actions/setup/action.yml). Target: 15 minutes or less at p90, through Turborepo remote cache (`TURBO_TOKEN` secret, `TURBO_TEAM` variable; [tooling.md](tooling.md#turborepo-remote-cache-vercel)), `--affected` lint/typecheck, and sharded browser tests.

## Jobs

| Check name | Runs |
| --- | --- |
| `pr-title` | commitlint on the PR title (squash merges use it as the commit message). Re-run on title or description edits by [`pr-title.yml`](../../.github/workflows/pr-title.yml) with the same check name |
| `verify` | `turbo run build codegen`; `turbo run lint typecheck --affected` (includes the docs MDX completeness check, [docs-site.md](docs-site.md#mdx-completeness-check)); `pnpm lint:repo` (check-deps, root ESLint, Prettier); `pnpm codegen:check` and `git diff --exit-code`; `changeset status --since=origin/<base>`; Vitest `node` project (blob report with coverage); `node --test` suites of tokens (includes `check-contrast`), icons and `tools/*` |
| `browser-tests` | Aggregates `browser-tests (<engine> <n>/3)`: the Vitest `browser` project in the pinned Playwright container, Chromium, Firefox and WebKit × 3 shards, each uploading a blob report with coverage |
| `stories` | `turbo run build-storybook --filter=docs`, then the Vitest `storybook` project (render, `play`, axe as errors) three times: light, dark and high-contrast (`STORYBOOK_THEME`). Visual screenshots join it with the visual-regression work |
| `e2e-frameworks` | Aggregates `e2e-frameworks (<app>)`, one job per playground app: builds the app and its dependencies (`turbo run build --filter=<app>...`), then `pnpm e2e` for its projects: react19, react18, next / angular, angular-zoneless / vue, nuxt / html-cdn ([testing.md](testing.md#cross-framework-e2e-playwright)) |
| `quality-gates` | `pnpm size` (fails over budget; table in the job summary); `pnpm api-diff` against `@heliumui/ui@latest`, falling back to the base branch's manifest (report only until R-08); Tachometer render benchmarks, the PR against the base commit built in a worktree (fails on > 5% slower or a long-task breach; [benchmarks.md](benchmarks.md)); the competitor comparison (heliumui, Web Awesome, Shoelace, Material Web: size and render time) in the job summary and a sticky PR comment, failing on a heliumui regression against the base unless the PR has the `perf-regression-accepted` label; merged coverage per engine (node + browser blobs, 90% lines / 85% branches) |

Skipped jobs count as passing (the `features` outputs of `verify` switch `stories` and `e2e-frameworks` on when their files exist). Jobs that do not need the playgrounds build with `--filter='!./apps/playground-*'`; `verify` builds them, which also type-checks their templates (Angular `strictTemplates`, `vue-tsc`). The matrix jobs report through small aggregate jobs so that the required check names do not depend on the matrix.

### Known gaps

- **Coverage is not blocking yet** (`continue-on-error`): merged node + Chromium coverage is about 82% lines / 69% branches today, then mostly the data-grid model (`server.ts`, `csv.ts`) and the codegen CLI. P0-45 and P2-01 have landed (the grid model is now at 100% lines in the node project); remove `continue-on-error` once a CI run confirms the merged numbers pass. The coverage merge (`vitest --merge-reports`) has not been run on GitHub yet; it worked locally with Chromium blobs.
- **No size-limit PR comment.** TDD §23 mentions a size action that comments the diff; the job writes the size-limit table to the job summary instead. The competitor comparison comment (R-13) carries heliumui's per-component sizes and their change against the base. `quality-gates` is the only job with `pull-requests: write` (for that comment).
- **`attw`** (Are the Types Wrong) from TDD §23 is not installed. `publint --strict` runs in each package's `lint`.
- `verify` runs `build codegen` across all packages (not `--affected`) because `codegen:check` compares every package and needs built types; with remote cache this is mostly cache hits.
- Build/codegen and lint run in separate Turborepo invocations: `codegen` rewrites `packages/components/package.json`, and a concurrent `pnpm run` in another package can read it half-written ("Unexpected end of JSON input").
- **e2e runs every project on each PR** (8 projects in 4 jobs). TDD §23 runs a subset on PRs and the full matrix nightly; split it when `nightly.yml` exists. The Angular jobs use Angular 21 only (TDD: current and previous major; [adapters.md](adapters.md#angular-heliumuiangular)).
- The workflows pass `actionlint` 1.7.7 (run in the release-infrastructure wave without `shellcheck`, so the `run:` scripts were not shell-linted).

### Pinning

Actions are pinned to commit SHAs with the release tag in a comment (checkout v7.0.1, setup-node v7.2.0, pnpm/action-setup v6.1.1, upload-artifact v7.0.2, download-artifact v8.0.2), and the Playwright image to `v1.65.1-noble@sha256:…`, which must match the `playwright` devDependency. Keeping them current (Dependabot or Renovate for `github-actions` and the image) is part of R-06.

## Branch protection for `main`

Set these in **Settings → Rules → Rulesets** (or classic branch protection) for `main`. They need a repository admin.

- **Require a pull request before merging**: 1 approval; dismiss stale approvals on new commits; **require review from Code Owners** (first replace the placeholder teams in `.github/CODEOWNERS`); require conversation resolution.
- **Require status checks to pass**, with "require branches to be up to date" off (the merge queue tests the merged result instead). Required checks: `pr-title`, `verify`, `browser-tests`, `stories`, `e2e-frameworks`, `quality-gates`. Pick them from the list after the first CI run, so the source is GitHub Actions.
- **Require merge queue**: merge method squash; build concurrency 5; minimum group size 1; status check timeout 30 minutes. `ci.yml` listens to `merge_group` for this.
- **Allowed merge methods**: squash only (repository setting), with the default commit message set to "Pull request title".
- **Block force pushes** and **restrict deletions**; require linear history.
- Do not allow bypassing, except a release bot if `release.yml` needs to push the version commit (decide in the release tasks).
- Later: `security.yml` checks (R-06) and the `api-diff-override` label flow (R-08) add to this list.
