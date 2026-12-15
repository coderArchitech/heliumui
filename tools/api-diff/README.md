# api-diff

Compares the public API in `packages/components/custom-elements.json` with the manifest of the last published `@heliumui/ui` and prints the minimum semver bump the change needs (TDD §24). Private workspace tool, not published; runs directly on Node 24 (type stripping, no build).

## Run

From the repository root:

```sh
pnpm api-diff                                          # against @heliumui/ui@latest on npm
pnpm api-diff --base old/custom-elements.json          # against a file
pnpm api-diff --fallback-base base.json                # npm first; the file if nothing is published or npm is down
pnpm api-diff --changesets .changeset                  # exit 1 if the changesets ask for less than the diff needs
pnpm api-diff --format markdown --summary              # also append the report to the GitHub job summary
node tools/api-diff/src/cli.ts --help                  # every option
pnpm --filter api-diff test                            # node --test suites
```

While nothing is published (now), `pnpm api-diff` prints a note and exits 0; CI compares with the manifest on the base branch instead. Removals, narrowed types, changed defaults and changed event details are `major`; new tags, members and widened types are `minor`; description, `@status` and `@since` changes are `patch`. CI fails a PR whose changesets ask for less than the diff needs, unless it has the reviewed `api-diff-override` label (task R-08; `--override` / `API_DIFF_OVERRIDE=true`).

Full rules: [docs/contributing/releasing.md](../../docs/contributing/releasing.md#api-diff-pnpm-api-diff).
