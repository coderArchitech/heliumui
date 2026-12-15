# ci

The logic behind the CI workflows (TDD §21, §23, §26; tasks R-04 to R-06), kept out of YAML so it can be tested. Private workspace tool; runs on Node 24 directly. `apply-visual` uses only Node built-ins, so a privileged job can run it from a sparse checkout without installing anything.

```sh
node tools/ci/src/cli.ts workflows        # action pins, permissions, triggers, script injection
node tools/ci/src/cli.ts licenses         # licence allowlist
node tools/ci/src/cli.ts telemetry        # no network calls in dist/ and cdn/ (build first)
node tools/ci/src/cli.ts apply-visual --from <artifact> --to .   # visual-update.yml
node tools/ci/src/cli.ts help
pnpm --filter ci test
```

Rules and workflows: [docs/contributing/ci.md](../../docs/contributing/ci.md).
