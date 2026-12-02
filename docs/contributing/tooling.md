# Repository tooling

What runs where, plus the decisions this repo made where the TDD (§4, §9, §26, §27) does not say.

## Commands

| Command | Runs |
| --- | --- |
| `pnpm build` / `pnpm codegen` / `pnpm test` | `turbo run <task>` across the workspace |
| `pnpm lint` | `turbo run lint typecheck`, then `pnpm lint:repo` |
| `pnpm lint:repo` | `check-deps`, ESLint on root config files and `scripts/`, `prettier --check .` |
| `pnpm lint:deps` | `check-deps` only ([packages.md](packages.md#dependency-rules)) |
| `pnpm format` | `prettier --write .` |
| `pnpm codegen:check` | Fails if a committed generated file is stale ([codegen.md](codegen.md)) |
| `pnpm size` | `size-limit` with the `.size-limit.json` budgets that `pnpm codegen` generates |
| `pnpm api-diff` | Compare the manifest with the last published one and print the minimum semver bump ([releasing.md](releasing.md#api-diff-pnpm-api-diff)) |
| `pnpm changeset` | Record a change ([releasing.md](releasing.md)) |
| `pnpm commitlint` | Check commit messages, e.g. `pnpm commitlint --from origin/main` |
| `pnpm new:component <name>` | Plop generator for a component skeleton, then `pnpm codegen` ([new-component.md](new-component.md)) |
| `pnpm dev` | `turbo run dev --filter=docs...`: Storybook on `localhost:6006` ([docs-site.md](docs-site.md)) |

## Catalog versions and `minimumReleaseAge`

`pnpm-workspace.yaml` skips npm versions younger than 3 days. A catalog range whose only matching versions are newer than that cannot install. `vite` is `^8.3.8` rather than `^8.4.0` for this reason: 8.4.0 came out on 2026-11-26. The `^` range moves to 8.4.x by itself once it is old enough.

The Vitest packages are pinned to `4.1.12` (`@vitest/browser-playwright`, `@vitest/coverage-istanbul`), because they must match `vitest` exactly. Vitest 5 is out, but the TDD (§21) and the catalog use 4.

## Turborepo remote cache (Vercel)

`turbo.json` holds no remote-cache settings. Turborepo reads the credentials from the environment, so nothing secret is committed:

| Variable | Where it comes from |
| --- | --- |
| `TURBO_TOKEN` | A Vercel access token scoped to the team. In CI it is the `TURBO_TOKEN` repository secret |
| `TURBO_TEAM` | The Vercel team slug. In CI it is the `TURBO_TEAM` repository variable (not a secret) |

CI sets both at the workflow level (TDD §23 `ci.yml`). Locally, run `npx turbo login && npx turbo link` once, or export the two variables in your shell. Never put them in a committed `.env` file. Without them Turborepo uses the local cache only, which is fine.

Optional hardening for later: set `remoteCache.signature: true` in `turbo.json` and provide `TURBO_REMOTE_CACHE_SIGNATURE_KEY` in CI, so cache artifacts are signed. It is off for now because every developer would need the key.

## ESLint

[`eslint.config.js`](../../eslint.config.js), ESLint 9 flat config.

- `@eslint/js` recommended, `typescript-eslint` recommended (not the type-checked set, so lint does not need a build), `eslint-config-prettier` last.
- `eslint-plugin-lit`, `eslint-plugin-wc` and `eslint-plugin-lit-a11y` recommended sets apply to `packages/**/*.ts` and `apps/**/*.ts`.
- Security rules (TDD §26), all errors:
  - `no-restricted-imports` bans `lit/directives/unsafe-html.js` and `unsafe-svg.js` (and the `lit-html/` paths), and `no-restricted-syntax` bans importing `unsafeHTML` / `unsafeSVG` by name from anywhere.
  - Assigning `innerHTML` or `outerHTML` is banned with `no-restricted-syntax`. This differs from the TDD's `no-restricted-properties`, which would also ban reading them; reading is safe and tests need it.
  - `no-restricted-properties` bans `insertAdjacentHTML`, `setHTMLUnsafe`, `Document.parseHTMLUnsafe`, `document.write` and `document.writeln`.
  - `no-eval`, `no-implied-eval`, `no-new-func`, `no-script-url`.
- The unsafe-directive allowlist is `UNSAFE_DIRECTIVE_ALLOWLIST` at the top of the config: `packages/icons/src/**` and `packages/components/src/utilities/unsafe-html/**`. The second path is a placeholder until the opt-in utility exists. Any addition needs a security review. The `innerHTML` assignment ban still applies inside the allowlist.

ESLint 9 is used because the task asked for it. ESLint has since marked 9.x as unsupported in favour of 10; moving to 10 is a small follow-up once `eslint-plugin-lit`, `-wc` and `-lit-a11y` are confirmed on it.

## Stylelint

[`stylelint.config.js`](../../stylelint.config.js). Stylelint 17, because `stylelint-use-logical` 2.x supports Stylelint below 18.

- `postcss-lit` parses `*.styles.ts` (Lit `css` literals).
- `csstools/use-logical: always` rejects physical properties and values, including `width`/`height` (use `inline-size`/`block-size`) \[FR-I18N-4\].
- Colours: `color-no-hex`, `color-named: never`, `function-disallowed-list` (`rgb`, `hsl`, `hwb`, `lab`, `lch`, `oklab`, `oklch`, `color` and the `a` forms) and `scale-unlimited/declaration-strict-value` on `*color`, `fill` and `stroke`. Allowed values are `var()`, CSS-wide keywords, `transparent`, `currentColor` and the CSS system colours for `forced-colors` blocks.
- `declaration-no-important`. TDD §9 allows `!important` only in `:host([hidden])`, so that one rule carries a `/* stylelint-disable-next-line declaration-no-important */` comment.

## Prettier

[`.prettierrc.json`](../../.prettierrc.json): print width 100, single quotes, trailing commas. YAML keeps double quotes (GitHub templates, `pnpm-workspace.yaml`).

Markdown is not formatted (see `.prettierignore`). The docs and wiki use compact `| --- |` tables, and Prettier always pads tables into aligned columns.

[`.gitattributes`](../../.gitattributes) forces LF line endings, so `prettier --check` gives the same result on Windows checkouts with `core.autocrlf=true`.

## Commit messages

[`commitlint.config.js`](../../commitlint.config.js) extends `@commitlint/config-conventional` (TDD §27). The TDD checks PR titles in CI because PRs are squash-merged. It does not ask for a local Git hook, so the repo has no Husky or lefthook. CI checks it in the `pr-title` job ([ci.md](ci.md)).

The two commits made before this setup (`Initial commit`, `First commit`) do not follow the convention, so `commitlint --from HEAD~1` reports them. Check from `origin/main` instead.

## TypeScript base options

`tsconfig.base.json` has every option from TDD §4. It adds four that the TDD does not list: `sourceMap`, `noImplicitOverride` (Lit lifecycle methods are written with `override`), `forceConsistentCasingInFileNames` and `skipLibCheck`.
