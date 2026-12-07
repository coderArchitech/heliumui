# playground-html

Plain HTML playground (TDD §15, §21, §26). Private workspace package, not published. No build step: `scenarios/pilot-form.html` and `scenarios/settings-form.html` use raw `ui-*` tags loaded by the CDN autoloader, with a few lines of plain JavaScript (`scenarios/*.js`) for the shared e2e scenarios [`/scenarios/pilot-form`](../../e2e/README.md#the-scenario-contract) and [`/scenarios/settings-form`](../../e2e/README.md#scenariossettings-form).

It is served by `e2e/serve.ts` with the strict Content-Security-Policy from TDD §26 (Trusted Types required, CSP reports collected), and maps:

| URL | Files |
| --- | --- |
| `/cdn/ui/cdn/` | `packages/components/cdn` (the CDN build in the `@heliumui/ui` tarball) |
| `/cdn/ui/dist/` | `packages/components/dist` (for `styles/global.css`) |
| `/cdn/tokens/` | `packages/tokens/dist` |

A published page uses jsDelivr URLs instead (`https://cdn.jsdelivr.net/npm/@heliumui/ui@VERSION/cdn/autoloader.js`); see the [root README](../../README.md#plain-html-cdn).

## Run

From the repository root, after `pnpm build`:

```sh
pnpm --filter playground-html dev         # http://localhost:4208/scenarios/pilot-form
pnpm e2e --project=html-cdn               # includes the CSP and autoloader checks
```

More: [docs/contributing/testing.md](../../docs/contributing/testing.md#cross-framework-e2e-playwright).
