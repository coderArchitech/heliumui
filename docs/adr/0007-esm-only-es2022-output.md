---
status: accepted
date: 2026-11-28
decision-makers: Engineering lead (TBD), platform engineering
consulted: Security, adopting teams' tech leads
informed: Adopting product teams
---

# ADR-007: Output is ESM only, targets ES2022, and ships no polyfills

## Context and Problem Statement

Published packages must work with modern bundlers (Vite, webpack, Angular CLI, Next.js), in Node for SSR and tests, and from a CDN with no build step. Each extra format (CommonJS, UMD) or downlevel target adds build complexity, dual-package hazards and bytes. Polyfills for custom elements, `ElementInternals` or the Popover API would add size and behaviour differences. What module format and language target do we ship?

## Decision Drivers

* Browser policy: last two majors of Chrome, Edge, Firefox, Safari plus Firefox ESR; features used only once Baseline "widely available", newer ones behind feature detection (`NFR-COMPAT-1`, `NFR-COMPAT-2`).
* Size budgets: polyfills and downlevelled syntax cost bytes every consumer pays (PRD "Performance and bundle-size budgets").
* Tree-shaking and per-component entries (`FR-PKG-2`, `FR-PKG-4`).
* Storybook 10 and the wider toolchain are ESM-only (PRD "Storybook").
* `FR-PKG-1`: ESM only, ES2022, readable unminified output with source maps.
* No dual-package hazard: one copy of `lit` and `@heliumui/core` per page.

## Considered Options

* ESM only, ES2022 target, no polyfills
* Dual ESM + CommonJS, ES2022
* ESM, ES2017 target (or older), with optional polyfill bundle

## Decision Outcome

Chosen option: "ESM only, ES2022, no polyfills", because every supported browser and bundler runs native ES2022 modules, and every platform feature the library depends on is either Baseline or feature-detected with an in-house fallback.

Rules (TDD §4, §5):

* Every package has `"type": "module"`; the `exports` map has no `require` condition. The `types` condition comes first; a `development` condition swaps in dev-only warnings (`FR-PKG-2`).
* `@heliumui/ui` is built unbundled with Vite library mode: one output module per source module, `target: 'es2022'`, `minify: false`, source maps on, `lit` and `@heliumui/core` external. Consumer bundlers minify.
* A separate CDN build bundles and minifies Lit and core into shared chunks with one entry per component plus the autoloader; SRI hashes go to `cdn/sri.json` (`FR-PKG-6`).
* TypeScript: `target: ES2022`, `module: ESNext`, `moduleResolution: bundler`. `lib` includes ES2023 typings; using a post-ES2022 built-in API is governed by the browser policy (Baseline widely available, or feature-detected), not by the `target`.
* No polyfills are shipped. Features newer than Baseline widely available (CSS anchor positioning, scoped registries, Reference Target) use feature detection and an in-house fallback (ADR-003, ADR-004, `NFR-A11Y-5`), not a polyfill.
* The supported browser list lives in one `browserslist` config used by build, lint and test (`NFR-COMPAT-3`).

### Consequences

* Good, because there is one module format, no dual-package hazard, and accurate `sideEffects` tree-shaking.
* Good, because readable unminified npm output gives useful stack traces; the CDN build covers no-build users.
* Good, because no polyfill code is ever loaded by consumers who do not need it.
* Bad, because CommonJS-only consumers (old Jest setups, legacy Node scripts) must use native ESM, Node's `require(esm)`, or a bundler.
* Bad, because browsers outside the policy (IE11, pre-Chromium Edge) are unsupported by design (`NFR-COMPAT-2`).
* Neutral, because consumers targeting older syntax can still transpile our output in their own build.

### Confirmation

* publint and Are The Types Wrong (bundler and node16 resolution) run on every PR (TDD §21, §23).
* Node import test loads every entry point in plain Node to catch top-level DOM access and non-ESM output (`FR-SSR-3`, TDD §18).
* size-limit budgets per entry point fail the build on growth (TDD §25).
* Build, lint and test read the one shared `browserslist` config (`NFR-COMPAT-3`); a change to it is a breaking change when it drops a browser (PRD "Versioning").

## Pros and Cons of the Options

### ESM only, ES2022, no polyfills

* Good, because it is the smallest and simplest output that runs natively everywhere in the support policy.
* Bad, because some older tooling needs configuration to consume ESM.

### Dual ESM + CommonJS

* Good, because legacy `require()` consumers work without changes.
* Bad, because two copies of `lit` or core can load (dual-package hazard), breaking the single-registry and version-guard model in ADR-004.
* Bad, because it doubles build output and the exports map surface to test.

### Older target with a polyfill bundle

* Good, because it widens browser reach.
* Bad, because the target browsers lack native custom elements, Shadow DOM or `ElementInternals`, which are not reliably polyfillable (`NFR-COMPAT-2`).
* Bad, because downlevelled class fields and private members cost bytes in every component.

## More Information

* PRD: ADR-007, `FR-PKG-1`, `FR-PKG-2`, `FR-PKG-4`, `FR-PKG-6`, `NFR-COMPAT-1`…`NFR-COMPAT-3`, "Engineering rules" (no polyfills, ES2022).
* TDD: §4 (TypeScript configuration), §5 (Vite config, exports map, development condition, CDN build), §18 (Node import test), §25 (size budgets).
* Revisit if a supported framework version or customer browser constraint (PRD open question "Customer browser constraints") requires CommonJS or an older target.
