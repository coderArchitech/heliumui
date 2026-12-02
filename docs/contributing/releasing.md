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

The `next` branch trigger in `release.yml` and the dist-tag handling in `tools/release.ts` are part of the release tasks, not this config.
