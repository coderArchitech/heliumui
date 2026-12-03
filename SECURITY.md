# Security policy

## Supported versions

heliumui is **pre-release**. Every package is at `0.0.0` and nothing has been published to npm yet, so there is no released version to patch. Until 1.0, security fixes land on `main` and ship in the next release.

| Version | Supported |
| --- | --- |
| `main` (unreleased, `0.0.0`) | Yes |
| Published releases | None yet |

After 1.0 the plan (PRD, "Versioning") is: the latest version gets fixes, and the previous major gets security and critical fixes for 12 months after the next major ships (the `v1-lts` line). This table will be updated with the first release.

## Reporting a vulnerability

**Do not open a public issue, discussion or pull request for a security problem.**

Report it privately through GitHub's private vulnerability reporting:

1. Go to the repository's [Security tab](https://github.com/coderArchitech/heliumui/security).
2. Choose **Report a vulnerability** ([direct link](https://github.com/coderArchitech/heliumui/security/advisories/new)).
3. Describe the problem, the affected package and version or commit, a reproduction (a minimal HTML page is ideal), and the impact you expect.

Only the maintainers can see the report. We will discuss it with you in the draft security advisory, agree on a fix and a disclosure date, and credit you in the advisory unless you prefer not to be named. If the **Report a vulnerability** button is missing, private reporting has not been switched on yet; open an issue that asks a maintainer to contact you, without any details of the problem.

## Scope

In scope: the published packages (`@heliumui/ui`, `@heliumui/core`, `@heliumui/tokens`, `@heliumui/icons`, `@heliumui/react`, `@heliumui/angular`, `@heliumui/vue`), including the CDN build in `@heliumui/ui/cdn`, and the release and CI workflows in this repository. Examples: script injection through a component property, slot or icon; a bypass of the Content-Security-Policy or Trusted Types support; a tampered build or publish step.

Out of scope: the private apps (`apps/*`: docs site, playgrounds, benchmarks) unless the problem reaches a published package, and vulnerabilities in third-party dependencies that are already public (report those upstream; we track them through dependency updates).

## How the library is built for security

- Components never render HTML strings: Lit's `unsafeHTML`/`unsafeSVG`, `innerHTML` assignment, `insertAdjacentHTML`, `eval` and similar APIs are banned by lint rules (TDD §26, [tooling.md](docs/contributing/tooling.md#eslint)).
- The plain-HTML playground runs under a strict Content-Security-Policy with Trusted Types, and the e2e suite fails on any CSP violation.
- `cdn/sri.json` in `@heliumui/ui` lists a Subresource Integrity hash for every CDN script.
- Releases will use npm trusted publishing with provenance (no long-lived npm token; [releasing.md](docs/contributing/releasing.md)).
