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
| `quality-gates` | `pnpm size` (fails over budget; table in the job summary); `pnpm api-diff --changesets .changeset` against `@heliumui/ui@latest`, falling back to the base branch's manifest: fails when the changesets ask for a smaller semver bump than the API change needs, unless the PR has the `api-diff-override` label (read live; merge queue reports only; [releasing.md](releasing.md#semver-check-in-ci-r-08)); Tachometer render benchmarks, the PR against the base commit built in a worktree (fails on > 5% slower or a long-task breach; [benchmarks.md](benchmarks.md)); the competitor comparison (heliumui, Web Awesome, Shoelace, Material Web: size and render time) in the job summary and a sticky PR comment, failing on a heliumui regression against the base unless the PR has the `perf-regression-accepted` label; merged coverage per engine (node + browser blobs, 90% lines / 85% branches) |

Skipped jobs count as passing (the `features` outputs of `verify` switch `stories` and `e2e-frameworks` on when their files exist). Jobs that do not need the playgrounds build with `--filter='!./apps/playground-*'`; `verify` builds them, which also type-checks their templates (Angular `strictTemplates`, `vue-tsc`). The matrix jobs report through small aggregate jobs so that the required check names do not depend on the matrix.

### Known gaps

- **Coverage is not blocking yet** (`continue-on-error`): merged node + Chromium coverage is about 82% lines / 69% branches today, then mostly the data-grid model (`server.ts`, `csv.ts`) and the codegen CLI. P0-45 and P2-01 have landed (the grid model is now at 100% lines in the node project); remove `continue-on-error` once a CI run confirms the merged numbers pass. The coverage merge (`vitest --merge-reports`) has not been run on GitHub yet; it worked locally with Chromium blobs.
- **No size-limit PR comment.** TDD §23 mentions a size action that comments the diff; the job writes the size-limit table to the job summary instead. The competitor comparison comment (R-13) carries heliumui's per-component sizes and their change against the base. `quality-gates` is the only job with `pull-requests: write` (for that comment).
- **`attw`** (Are the Types Wrong) from TDD §23 is not installed. `publint --strict` runs in each package's `lint`.
- `verify` runs `build codegen` across all packages (not `--affected`) because `codegen:check` compares every package and needs built types; with remote cache this is mostly cache hits.
- Build/codegen and lint run in separate Turborepo invocations: `codegen` rewrites `packages/components/package.json`, and a concurrent `pnpm run` in another package can read it half-written ("Unexpected end of JSON input").
- **e2e runs every project on each PR** (8 projects in 4 jobs, Chromium). TDD §23 runs a subset on PRs; `nightly.yml` now adds Firefox and WebKit for every project, so the PR set can be cut down later if PR time needs it. The Angular jobs use Angular 21 only (TDD: current and previous major; [adapters.md](adapters.md#angular-heliumuiangular)).
- The workflows pass `actionlint` 1.7.7 (run in the release-infrastructure wave without `shellcheck`, so the `run:` scripts were not shell-linted).

### Pinning

Actions are pinned to commit SHAs with the release tag in a comment (checkout v7.0.1, setup-node v7.2.0, pnpm/action-setup v6.1.1, upload-artifact v7.0.2, download-artifact v8.0.2, changesets/action v2.1.2, codeql-action v4.39.5, dependency-review-action v5.0.1, scorecard-action v2.6.0), and the Playwright image to `v1.65.1-noble@sha256:…`, which must match the `playwright` devDependency. New actions: take the SHA of a release at least two weeks old (`git ls-remote --tags https://github.com/<owner>/<repo>`, the `^{}` line for annotated tags).

This is enforced, not just a convention: `node tools/ci/src/cli.ts workflows` fails on a remote `uses:` that is not a full 40-character SHA with a `# vX.Y.Z` comment, a container or `docker://` image without a `sha256` digest, any `pull_request_target` trigger, missing or writable top-level `permissions` (jobs ask for `write` themselves), an attacker-controlled event field (`github.event.pull_request.title`, `github.head_ref`, …) expanded inside a `run:` script (pass it through `env:`), or something that looks like a token. It runs in `verify` (the `tools/ci` node tests check this repository's workflows) and in `security.yml`. [Dependabot](../../.github/dependabot.yml) proposes action updates weekly, SHA and comment together, with a 7-day cooldown.

## Nightly (`nightly.yml`)

TDD §21, §23, task R-04. 02:00 UTC on `main` (and by hand). Read-only; not a required check, so watch the Actions tab (or subscribe to workflow failure notifications).

| Job | Runs |
| --- | --- |
| `browser-tests (<engine> <n>/3)` | The whole `browser` project (not `--affected`) in Chromium, Firefox and WebKit, with coverage |
| `stories (<theme>)` | Every story in light, dark and high contrast |
| `e2e (<app>, <engine>)` | Every playground project in Chromium, Firefox and WebKit (`E2E_BROWSER`) |
| `visual` | The `visual` project in all three engines; skipped with a note until baselines exist ([testing.md](testing.md#visual-regression-visual-project)) |
| `memory (<app>)` | `E2E_SUITE=memory`: 1,000 dialog cycles per project keep the heap within 5% (Chromium) |
| `benchmarks` | Tachometer and the competitor comparison (absolute numbers, no base build), then `tools/ci bench-trend`: tonight vs last night vs the median of the previous 7 nights in the job summary, drift over 10% flagged (report only). The history (up to 120 nights) is the `bench-history` artifact (90 days), picked up from the most recent nightly run that has one |

## Security workflow (`security.yml`)

TDD §26, task R-06. Runs on every PR, on pushes to `main`, and weekly (Monday 05:17 UTC).

| Check name | Runs |
| --- | --- |
| `codeql (javascript-typescript)`, `codeql (actions)` | CodeQL `security-extended`, no build (`build-mode: none`); results in Security → Code scanning |
| `dependency-review` (PRs) | Fails when the PR adds a dependency with a known vulnerability of moderate severity or worse |
| `supply-chain` | `tools/ci workflows` (above); `tools/ci licenses`: production dependencies of the published packages must be MIT, MIT-0, ISC, 0BSD, BSD-2/3-Clause or Apache-2.0 (an SPDX `OR` passes if one side does), and no production dependency anywhere in the workspace may be strong copyleft (GPL, AGPL, SSPL, EUPL) without an alternative; then builds the packages and runs `tools/ci telemetry`: no `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket` or `EventSource` in any `packages/*/dist` or `cdn` file, except one call per allowlisted source found through the file's source map (only `src/icon/registry.ts`, the icon loader) |
| `scorecard` (main, weekly) | OpenSSF Scorecard, SARIF to code scanning and published to the Scorecard API (target 7 or more) |

Locally: `node tools/ci/src/cli.ts workflows`, `… licenses`, and after `pnpm build`, `… telemetry`. The TDD names `license-checker`; `pnpm licenses list --json` gives the same data without another dependency.

## Branch protection for `main`

Set these in **Settings → Rules → Rulesets** (or classic branch protection) for `main`. They need a repository admin.

- **Require a pull request before merging**: 1 approval; dismiss stale approvals on new commits; **require review from Code Owners** (first replace the placeholder teams in `.github/CODEOWNERS`); require conversation resolution.
- **Require status checks to pass**, with "require branches to be up to date" off (the merge queue tests the merged result instead). Required checks: `pr-title`, `verify`, `browser-tests`, `stories`, `e2e-frameworks`, `quality-gates`. Pick them from the list after the first CI run, so the source is GitHub Actions.
- **Require merge queue**: merge method squash; build concurrency 5; minimum group size 1; status check timeout 30 minutes. `ci.yml` listens to `merge_group` for this.
- **Allowed merge methods**: squash only (repository setting), with the default commit message set to "Pull request title".
- **Block force pushes** and **restrict deletions**; require linear history.
- Do not allow bypassing, except a release bot if `release.yml` needs to push the version commit (decide in the release tasks).
- Also required: `codeql (javascript-typescript)`, `codeql (actions)`, `dependency-review` and `supply-chain` from `security.yml` (R-06). Enable **code scanning** (Settings → Code security) so CodeQL and Scorecard results upload, and Dependabot version updates for `github-actions`.
- Labels the workflows read (create them in **Issues → Labels**): `api-diff-override` (R-08, quality-gates), `perf-regression-accepted` (R-13, quality-gates), `publish-snapshot` (R-03, snapshot.yml), `update-snapshots` (R-05, visual-update.yml). Restrict who applies them by keeping triage/write access to maintainers.
