# Changesets and releases

Config: [`.changeset/config.json`](../../.changeset/config.json), following TDD §24.

- **One version for everything.** The `fixed` group is `["@heliumui/*"]`, so every published package (core, ui, tokens, icons, react, angular, vue, codemods) shares one version number. A glob is used instead of the TDD's explicit list so that a new package joins the group automatically.
- **Private packages are never versioned.** `privatePackages: { version: false, tag: false }` keeps apps (`docs`, `playground-*`, `benchmarks`) and tools out of version PRs. This replaces the TDD's `ignore` list, because Changesets rejects ignore entries that name packages which do not exist yet.
- **Changelog:** `@changesets/changelog-github` against `coderArchitech/heliumui`, so entries link the PR and author. It needs a `GITHUB_TOKEN` when `changeset version` runs; the release workflow provides it.
- `access: public`, `baseBranch: main`, `updateInternalDependencies: patch`, `commit: false`.

Until the first `@heliumui/*` package exists, `pnpm changeset status` prints `fixed: … does not match any package`. That message is expected and does not fail the command (exit code 0).

## Writing a changeset

```sh
pnpm changeset
```

Pick the bump, then write the summary for consumers ("`ui-select` now supports option groups"), not for maintainers. Docs-only or test-only PRs add an empty changeset (`pnpm changeset --empty`). See TDD §27.

## Channels

| Channel | npm dist-tag | How |
| --- | --- | --- |
| Stable | `latest` | Merge the "chore: version packages" PR on `main` |
| Prerelease | `next` | Pre mode on the `next` branch (below) |
| PR snapshot | `pr-<number>` | `publish-snapshot` label (`snapshot.yml`) |
| LTS | `v1-lts` | `release/v1` branch with its own Changesets flow |

### Prerelease (`next`)

Use it for majors and large features that need real-app testing before `latest`.

```sh
git switch -c next main
pnpm changeset pre enter next      # writes .changeset/pre.json; commit it
pnpm changeset                     # add changesets as usual
pnpm changeset version             # versions become e.g. 2.0.0-next.0
```

The release workflow publishes from `next` under the `next` dist-tag. Every later `changeset version` on the branch bumps the counter (`-next.1`, `-next.2`). To finish:

```sh
pnpm changeset pre exit            # commit the updated pre.json
pnpm changeset version             # final versions, e.g. 2.0.0
```

Then merge `next` into `main` and the normal stable release runs. Do not merge `next` into `main` while `.changeset/pre.json` is in pre mode.

`release.yml` runs on pushes to `next` too, and `tools/release` publishes a `-next.N` version under the `next` dist-tag (never `latest`).

The dist-tag is the prerelease's first identifier, so `pnpm changeset pre enter rc` gives `-rc.N` versions under the `rc` dist-tag. The v1.0 release candidate works that way: see [release-candidate.md](release-candidate.md) for its runbook and `pnpm release:readiness` for its entry criteria. A stable version pushed to `next` would publish to `latest`, so exit pre mode on a branch that merges into `main` rather than versioning on `next`.

## Release workflow (`release.yml`)

Every push to `main`, `next` or `release/v*` runs [`.github/workflows/release.yml`](../../.github/workflows/release.yml):

1. **`version`** (no secrets, no approval). [changesets/action](https://github.com/changesets/action) opens or updates the **"chore: version packages"** PR while changesets are pending. When none are pending, `node tools/release/src/cli.ts status` asks the registry whether the version on disk is published yet.
2. **`publish`** (only when it is not; GitHub environment `npm-release`, so a maintainer approves the run). Builds, checks generated files are committed, then changesets/action runs `pnpm release`, which is [`tools/release`](../../tools/release/README.md) `publish`:
   1. recomputes `cdn/sri.json` (SRI `sha384` of every CDN script) from the files about to be packed;
   2. `pnpm pack` + the tarball checks below, for every public package; nothing is published if one fails;
   3. writes a CycloneDX 1.6 SBOM per package to `sbom/` (from `pnpm list --prod`, with licences);
   4. `npm publish <tarball> --access public --tag <dist-tag> --ignore-scripts --provenance`, dependencies first (`core` and `tokens` before `ui`, `ui` before the adapters), skipping versions already on the registry, and stopping at the first failure. Re-running the workflow after a partial failure is safe.
   5. reports each new version to changesets/action (`CHANGESETS_OUTPUT`, plus a `New tag:` log line), which pushes the Git tag and creates the GitHub release; the workflow then attaches the SBOM to each release.
3. **`docs`**: after a publish from `main`, calls the production docs deploy ([`docs-deploy.yml`](../../.github/workflows/docs-deploy.yml)), so the docs never get ahead of npm.

Dist-tags come from the version and branch: stable from `main` → `latest`, `X.Y.Z-next.N` → `next`, stable from `release/vN` → `vN-lts`, `0.0.0-pr-<n>-<sha>` → `pr-<n>`. A prerelease never goes to `latest`. A real publish refuses to run outside GitHub Actions and refuses the `0.0.0` placeholder; locally use `--dry-run`:

```sh
pnpm build
pnpm release --dry-run --out /tmp/pack     # SRI, pack + check, SBOMs, npm publish --dry-run
```

**Staged publishing (optional).** Set the repository variable `NPM_STAGE` to `true` and the workflow runs `pnpm release --stage` (`npm stage publish`): each version waits on npmjs.com until a maintainer approves it with 2FA (npm 11.15+). The Git tags and GitHub releases are still created when the job finishes, before the approval. npm trusted publisher configurations created after 2026-09-03 allow only staging unless direct publishing is switched on for them, so either switch it on for `release.yml` or set `NPM_STAGE`.

**SBOM generator.** TDD §24 names `cdxgen`. The release builds the SBOM itself from pnpm's resolved production tree instead: `cdxgen` is a large tool with its own dependency tree that would be fetched at release time, and the npm graph is all the SBOM needs.

### What maintainers configure

| Where | What |
| --- | --- |
| npmjs.com, each `@heliumui/*` package | Trusted publisher: GitHub Actions, repository `coderArchitech/heliumui`, workflow `release.yml`, environment `npm-release`, direct publish allowed (or use `NPM_STAGE`). Package access: "Require two-factor authentication and disallow tokens". First publish of a new name: `npm stage publish` from a maintainer account, or see the [S5 report](../spikes/s5-trusted-publishing.md) |
| GitHub environment `npm-release` | Required reviewers (maintainers); deployment branches `main`, `next`, `release/v*` |
| GitHub environment `production-docs` | Required reviewers; secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` ([docs-site.md](docs-site.md)) |
| Repository secret `RELEASE_PR_TOKEN` (optional) | GitHub App installation token or fine-grained PAT (contents + pull requests write). Without it the version PR is opened by `GITHUB_TOKEN`, which does not start CI: close and reopen the PR to run it |
| Repository variable `NPM_STAGE` (optional) | `true` to stage instead of publish |
| Repository settings → Actions | "Allow GitHub Actions to create and approve pull requests" (the version PR) |

No npm token is stored anywhere.

## PR snapshots (`snapshot.yml`)

Add the **`publish-snapshot`** label to a pull request to try it in a real app before merge. [`snapshot.yml`](../../.github/workflows/snapshot.yml) publishes every package as `0.0.0-pr-<n>-<sha7>` under the `pr-<n>` dist-tag and posts a sticky comment with the install command (`npm install @heliumui/ui@pr-123`). Each new commit publishes again while the label is on; remove the label to stop.

- `pack` (read-only, no secrets) checks out the PR head, sets the snapshot version, builds, recomputes SRI, packs and checks, and uploads the tarballs.
- `publish` (environment `npm-snapshot`, `id-token: write`) runs no PR code: it checks out `tools/release` from the base commit, downloads the tarballs and runs `publish-packed`, which accepts only `@heliumui/*` tarballs at the version it works out from the PR number and head SHA, never `latest`, with `--ignore-scripts` and provenance.
- `comment` (`pull-requests: write`) updates the sticky comment.

Same-repository PRs only: a fork's PR gets no OIDC token. To snapshot a fork's change, a maintainer pushes the branch to this repository and labels that PR. Snapshot versions are never deleted from npm (unpublishing is limited); they sort below every real version, so `latest` and ranges like `^1.0.0` never pick them.

Maintainers configure: a **second trusted publisher** on each `@heliumui/*` package (workflow `snapshot.yml`, environment `npm-snapshot`, direct publish allowed; npm allows several configurations per package since 2026-09), the `npm-snapshot` environment with required reviewers, and the `publish-snapshot` label.

## Pack check and trusted publishing

`pnpm pack:check` ([`scripts/pack-check.ts`](../../scripts/pack-check.ts), on the `tools/release` pack and check modules) packs every public `@heliumui/*` package with `pnpm pack` and fails if a tarball still has a `workspace:` or `catalog:` range, misses a file its `exports` point at, lacks `LICENSE`, ships build or test leftovers, or has an internal dependency off the fixed version. `--npm-dry-run` adds `npm publish <tarball> --dry-run`; `--out <dir>` keeps the tarballs for the publish step. Run it after `pnpm build`.

Publishing uses npm trusted publishing (OIDC, provenance, no `NPM_TOKEN`) with npm 11.5.1 or later. The manual **Publish dry run** workflow (`.github/workflows/publish-dry-run.yml`) runs `tools/release publish --dry-run` and can publish a throwaway canary to a test scope to prove the OIDC setup. What has to be set up on npmjs.com first (by people) is in the [spike S5 report](../spikes/s5-trusted-publishing.md). `pnpm publish` also works (it runs `npm publish` on its own tarball), but `tools/release` uses `pnpm pack` + `npm publish` so it publishes exactly the tarballs it checked.

## API diff (`pnpm api-diff`)

`tools/api-diff` compares the public API in `packages/components/custom-elements.json` with the manifest of the last published `@heliumui/ui` and prints the minimum semver bump (TDD §24). It is a workspace tool package rather than the TDD's single `tools/api-diff.ts` file, so it can carry its own tests (`node --test`, run by `pnpm test`). It is a root script, not a per-package Turborepo task, because packages may not depend on `tools/*` ([packages.md](packages.md#dependency-rules)).

```sh
pnpm api-diff                                          # against @heliumui/ui@latest on npm
pnpm api-diff --base old/custom-elements.json          # against a file
pnpm api-diff --fallback-base base.json                # npm first; the file if nothing is published or npm is down
pnpm api-diff --changesets .changeset                  # exit 1 if the changesets ask for less than the diff needs
pnpm api-diff --format markdown --summary              # also append the report to the GitHub job summary
```

Where the baseline comes from, in order: `--base`; the `customElements` file (default `custom-elements.json`) inside the tarball of `--package` (default `@heliumui/ui`) at `--tag` (default `latest`) on `$npm_config_registry` or registry.npmjs.org; `--fallback-base`. With none of them (nothing published yet, no fallback) it prints a note and exits 0. CI uses the manifest on `origin/main` as the fallback until the first release.

| Change (per tag) | Bump |
| --- | --- |
| Removed tag, property, attribute, method, event, slot, part, CSS property or CSS state (a rename is a removal plus an addition) | major |
| Property, attribute or CSS property syntax type that no longer accepts every old value; any event detail or method signature change; changed default; property became read-only, lost its attribute or stopped reflecting; `@model` changed or removed | major |
| New tag or member; widened union type; new deprecation; `@model` added; property became writable or started reflecting | minor |
| Description, summary, `@status`, `@since` or deprecation note changed | patch |

Only custom element declarations with a tag are compared, and only public instance members (no `private`, `protected`, `#private` or `static`). Type texts are compared after collapsing whitespace and quote style, and unions are compared as sets, so reformatting is not a change. A narrowing hidden behind a named type alias (`type: { text: 'ButtonVariant' }`) is not seen; give the manifest the expanded union (the analyzer does this for inline unions).

### Semver check in CI (R-08)

`quality-gates` runs `pnpm api-diff --fallback-base <base branch manifest> --changesets .changeset` on every pull request and **fails when the pending changesets request a smaller bump than the API change needs** (all pending changesets count, since the comparison is with the last release). The report is in the job summary either way.

- Fix: add a changeset with the bump the report names (`pnpm changeset`).
- **`api-diff-override` label**: a maintainer who has reviewed the change (a false positive, or a deliberate exception) adds it and re-runs `quality-gates`; the label is read live, and the failure becomes a warning in the summary. Label PRs only after review: it is the escape hatch, and branch protection's Code Owner review is what keeps it honest.
- The merge queue only reports (the PR already passed, and merging does not change its changesets).
- While the version is `0.x`, Changesets turns a `major` changeset into `1.0.0`. In pre-1.0 betas ask for `minor` for a breaking change and use the `api-diff-override` label.

`pnpm api-diff --override` (or `API_DIFF_OVERRIDE=true`) is what the label sets.
