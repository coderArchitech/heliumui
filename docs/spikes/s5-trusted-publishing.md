# Spike S5: trusted publishing dry run

| | |
| --- | --- |
| Task | P0-09 (TDD §24, §28) |
| Date | 2026-12-03 |
| Outcome | **Keep the TDD §24 sequence:** `pnpm pack` every public package, verify the tarballs, then `npm publish <tarball>` with npm 11.5.1+ under trusted publishing (OIDC, provenance, no `NPM_TOKEN`). The pack and verification part runs locally and in a manual workflow; the real publish needs npm accounts and settings that only people can create. No new ADR. |

## Question

TDD §24: can the release publish every `@heliumui/*` package from GitHub Actions with npm trusted publishing and provenance, given that pnpm workspaces use `workspace:` and `catalog:` ranges? Does `pnpm publish` alone support trusted publishing?

## What was built

- [`scripts/pack-check.ts`](../../scripts/pack-check.ts) (`pnpm pack:check`): packs every public `@heliumui/*` package with `pnpm pack` and checks each tarball: no `workspace:`/`catalog:`/`link:`/`file:` range left; every `exports`/`main`/`types`/`bin` target present; `LICENSE` included; not `private`; nothing that must not ship (`.tsbuildinfo`, tests, `.env`, `node_modules`); internal `@heliumui/*` dependencies at the one fixed version (Changesets fixed group). With `--npm-dry-run` it runs `npm publish <tarball> --dry-run --access public` on each. Tarballs and a JSON report stay in `--out`, so a later step publishes exactly what was checked. This is the first half of `tools/release.ts` (R-01).
- [`.github/workflows/publish-dry-run.yml`](../../.github/workflows/publish-dry-run.yml) (manual `workflow_dispatch`): job `pack` builds, runs the pack check with the npm dry run and uploads the tarballs; job `canary` (only with the `publish` input) publishes a throwaway `<scope>/trusted-publishing-canary@0.0.0-spike.<run>` with `id-token: write`, npm 11.21.3 and **no token**, then checks the provenance attestation on the registry.

## Results (this container, 2026-12-03)

`pnpm build && node scripts/pack-check.ts --npm-dry-run --tag spike` (npm 10.9.9, pnpm 10.34.9):

| Package | Files | Tarball | Checks | `npm publish --dry-run` |
| --- | --- | --- | --- | --- |
| `@heliumui/angular` (from `dist/`, `publishConfig.directory`) | 5 | 8.6 KB | ok | ok |
| `@heliumui/ui` | 85 | 90.4 KB | ok | ok |
| `@heliumui/core` | 64 | 57.4 KB | ok | ok |
| `@heliumui/icons` | 149 | 10.1 KB | ok | ok |
| `@heliumui/react` | 18 | 3.1 KB | ok | ok |
| `@heliumui/tokens` | 24 | 42.8 KB | ok | ok |
| `@heliumui/vue` | 22 | 5.2 KB | ok | ok |

`pnpm pack` replaced every `workspace:*` and `catalog:` range with the real version and packed `@heliumui/angular` from its `dist/` (`publishConfig.directory`).

## Findings

1. **`pnpm publish` delegates to npm.** pnpm 10.34.9 packs the package itself and then runs `npm publish <tarball>` (read from pnpm's source: `publish` → `runNpm(["publish", …tarball])`). So OIDC and provenance come from whichever npm is on `PATH`, and `pnpm publish` works with trusted publishing when npm 11.5.1+ is installed. The TDD's explicit `pnpm pack` + `npm publish` is still preferred: `tools/release.ts` needs the tarball anyway to skip versions already on the registry, to verify contents before publishing and to publish exactly what was checked.
2. **npm 11.5.1+ is needed on the runner.** Node 24's bundled npm may be older; the workflow installs a pinned npm (11.21.3). Node 22 ships npm 10 (this container), which can dry-run but not exchange OIDC tokens.
3. **Trusted publishing is configured per package, and only for packages that exist.** Each of the seven packages needs a trusted publisher entry (repository `coderArchitech/heliumui`, workflow file `release.yml`, environment `npm-release`) on npmjs.com, so the very first publish of each name must be done once by a person with a token or from an npm account session, before OIDC can take over. Provenance is automatic with trusted publishing from a public repository.
4. **The dry run cannot test the OIDC exchange.** `npm publish --dry-run` never contacts the token endpoint, so the only real test is the canary job.

## Left for people (needs npm access)

- Create or confirm the `@heliumui` npm org, and a test scope (default input `@heliumui-spike`).
- Publish the canary once by hand, add the trusted publisher (repository, `publish-dry-run.yml`, environment `npm-spike`), create the `npm-spike` environment with required reviewers, then run **Publish dry run** with `publish: true` and check the provenance badge on npmjs.com.
- Before the first beta (R-01): reserve the seven `@heliumui/*` names with a first manual publish (for example `0.0.0` under a `reserve` dist-tag), add `release.yml` as their trusted publisher, and disable token publishing in each package's settings.

## Recommendation

Build R-01's `tools/release.ts` on `scripts/pack-check.ts`: pack and verify, compute SRI, then `npm publish <tarball> --access public --tag <channel>` per package with npm 11.5.1+, skipping versions that already exist, from a `release.yml` job with `id-token: write` in the `npm-release` environment.
