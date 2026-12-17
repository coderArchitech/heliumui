# release

Packs, checks and publishes the public `@heliumui/*` packages (TDD §23, §24; tasks R-01, R-03). Private workspace tool, not published; runs directly on Node 24 (type stripping, no build) and uses only Node built-ins, so a privileged CI job can run it without installing dependencies.

```sh
pnpm release --dry-run --out /tmp/pack            # what release.yml runs, without registry writes
node tools/release/src/cli.ts status               # needed=true when the version on disk is unpublished
node tools/release/src/cli.ts snapshot --pr 12 --sha <sha> --out pack       # PR snapshot tarballs
node tools/release/src/cli.ts publish-packed --dir pack --version 0.0.0-pr-12-abc1234
node tools/release/src/cli.ts help
pnpm release:readiness [--full]                    # read-only RC entry criteria (readiness)
pnpm --filter release test                         # node --test, with a fake npm/pnpm
```

| Module | Does |
| --- | --- |
| `workspace.ts` | Public packages, fixed version, publish order (dependencies first) |
| `tarball.ts`, `pack.ts` | `pnpm pack` and the tarball checks (also used by `scripts/pack-check.ts`) |
| `sri.ts` | `cdn/sri.json` recomputed from the files being packed |
| `sbom.ts` | CycloneDX 1.6 SBOM from `pnpm list --prod` |
| `channel.ts` | Dist-tag from version and branch; snapshot versions |
| `readiness.ts` | `pnpm release:readiness`: the release-candidate entry criteria the repo can verify ([release-candidate.md](../../docs/contributing/release-candidate.md)) |
| `registry.ts`, `publish.ts` | Skip versions on the registry; `npm publish`/`npm stage publish`; git-tag events for changesets/action |

A real publish only runs when `GITHUB_ACTIONS=true`. Tests inject a fake `exec`, so they never call npm. Process: [docs/contributing/releasing.md](../../docs/contributing/releasing.md#release-workflow-releaseyml).
