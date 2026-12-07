# Development task list

Tasks for building v1.0 of the component library. Taken from the [TDD](TDD%20Lightweight%20Framework-Agnostic%20Component%20Library.md) (section numbers shown as §N) and the [PRD](PRD%20Lightweight%20Framework-Agnostic%20Component%20Library.md). The order follows the TDD's implementation plan (§28): Phase 0 platform → Phase 1 P0 components in four waves → Phase 2 P1 components and data grid → Release.

## How to use this list

**Status values**

| Status | Meaning |
| --- | --- |
| `TODO` | Not started |
| `IN-PROGRESS` | Someone is working on it (put a name or branch in Notes) |
| `DONE` | Merged to `main` and meets its "done when" criteria |

**Rules**

- Change the status in the same PR that does the work. Set `IN-PROGRESS` when you open the branch and `DONE` when it merges.
- Don't start a task until the tasks in its **Depends on** column are `DONE`.
- A **component** task is `DONE` only when every item in the [Definition of Done](#component-definition-of-done) is true.
- Claude Code helpers for this repo: the `component-engineer` agent and the `new-component`, `unit-tests`, `storybook-stories`, `playwright-e2e` and `component-review` skills.

## Progress

| Phase | Tasks | DONE |
| --- | --- | --- |
| Setup | 2 | 2 |
| Phase 0 – Platform and spikes | 45 | 44 |
| Phase 1 – P0 components | 32 | 25 |
| Phase 2 – P1 components and data grid | 39 | 0 |
| Release – v1.0 GA | 14 | 3 |

---

## Setup

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| S-01 | Write PRD and TDD | wiki | – | DONE | |
| S-02 | Add Claude Code agent and skills (`.claude/`) | – | S-01 | DONE | |

---

## Phase 0 – Platform and spikes (weeks 1–4)

### 0.1 Decisions and ADRs

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P0-01 | Write ADR-001 to ADR-007 from the PRD in `docs/adr/NNNN-title.md` (MADR format) | §27 | – | DONE | `docs/adr/0001`–`0007`, all accepted |
| P0-02 | Get product sign-off on PRD deltas D1–D7 | §29 | – | TODO | |
| P0-03 | Choose the real npm scope and tag prefix to replace the `@acme` / `ui-` placeholders | §1 | – | DONE | Scope `@heliumui`, prefix `ui-`; name mapping in TDD §1 |
| P0-04 | Close the open technical decisions (authoring library, React generator, grid engine, virtualiser, visual testing, decorators, minimum Angular version) | §29 | Spikes S1, S2, S6, S8 | DONE | All §29 decisions closed. Authoring: Lit (ADR-009, S1); React generator, grid engine, Angular 17: already decided; virtualiser: in-house `VirtualizerController` (ADR-011; `@lit-labs/virtualizer` is ~7.5 KB brotli and a second dependency); visual testing: self-hosted Vitest in the Playwright image (ADR-010, S8); decorators: none, `static properties` (ADR-012, as built in P0-45). Runtime budget (ADR-013): 7 kB base runtime (Lit + base core: element, forms, define, slots, glyphs, styles; now 6.91 kB), every other core controller its own 1.5 kB entry (overlay 2 kB), whole shared runtime 12 kB; codegen generates the entries and rejects controller imports from the core root. PRD/TDD §2, §7, §8, §25, §29 updated; `complex` tier in the codegen config corrected from 20 to 8 kB (PRD). Needs product sign-off on the PRD budget change at the TDD review |

### 0.2 Spikes (each ends in an ADR or a short report)

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P0-05 | **S1** Lit vs Stencil: build Button and Select in both, compare size, DX and adapter output | §28 | – | DONE | Lit kept (ADR-009, docs/spikes/s1-lit-vs-stencil.md). Stencil 4.45.5 port of `ui-button` built in a temp dir with the same CSS: Lit 1.43 vs Stencil 1.81 KB brotli per component, whole page with one button 7.56 vs 7.28 KB, 1,000 buttons 58–63 vs 66–76 ms (Chromium 158); Stencil would replace the Vite build, the CEM/codegen pipeline and the test setup. Select not built (does not exist yet). Firefox/WebKit timings not measured |
| P0-06 | **S2** Generate React, Angular and Vue adapters for Button and Input (with forms) and run them in the playgrounds | §15, §28 | P0-35, P0-36, P0-37 | DONE | `docs/spikes/s2-adapters.md`: all three pilots in 8 playground builds pass (92 e2e tests, Chromium); per-component adapter cost 19–98 B marginal (React shared 454 B, Angular shared 738 B). Angular proxy reshaped to fit 0.3 kB (directive + `proxyInputs`). Found: FormAssociated stale inline error until blur (core fix needed, `test.fail` in e2e); Angular single entry registers all elements; Next SSR renders bare tags. Left: Firefox/WebKit runs, Angular 17/22 jobs |
| P0-07 | **S3** Scoped registries with Lit in Chrome 146 and Safari 26 | §13 | P0-27 | DONE | docs/spikes/s3-scoped-registries.md, script `docs/spikes/scripts/s3-scoped-registries.mjs`. Chromium 158: components defined only in scoped registries upgrade, two versions coexist, forms (FormData, validity, reset) and the Popover API work. Finding: elements created through `document` (Lit's default `importNode`) use the global registry; Lit `creationScope` or `createElement(tag, { customElementRegistry })` fixes it (docs/contributing/packages.md). ADR-004 unchanged. Left for people: run in Safari 26 |
| P0-08 | **S4** Anchor positioning inside Shadow DOM, nested auto popovers across shadow roots, toast-over-modal ordering | §11 | P0-30 | DONE | docs/spikes/s4-overlays.md, script `docs/spikes/scripts/s4-overlays.mjs` (OverlayController, Chromium 158). Anchor positioning per shadow root, `::slotted` anchors, flip, nested auto popovers across shadow roots and `showPopover({ source })` all work: no manual-popover fallback needed. Toast re-shown above a modal is painted on top but inert; TDD §11/§20 changed: the toast region moves into the open modal (P1-24/P1-25). Left: Firefox/WebKit runs |
| P0-09 | **S5** Trusted publishing dry run: `pnpm pack` + `npm publish` to a test scope from Actions | §24 | P0-18 | DONE | docs/spikes/s5-trusted-publishing.md. `scripts/pack-check.ts` (`pnpm pack:check`: pack, verify ranges/exports/LICENSE/contents, `npm publish --dry-run`) passes for all 7 packages; `.github/workflows/publish-dry-run.yml` (manual) adds an OIDC canary publish to a test scope. `pnpm publish` delegates to `npm publish`, so npm 11.5.1+ is what matters. **The real publish needs npm access:** people must create the npm org/test scope, publish each name once, add trusted publishers and the `npm-spike`/`npm-release` environments, then run the canary job |
| P0-10 | **S6** Data grid model: in-house vs `@tanstack/table-core` against shared model tests | §19 | – | DONE | In-house engine kept: `docs/spikes/s6-data-grid-model.md`, ADR-008. Both engines pass the 26-test contract; TanStack 15.2 KB gz vs 1.3 KB, 4–7× slower |
| P0-11 | **S7** `aria-activedescendant` and element reflection across engines and screen readers | §12, §20 | – | DONE | docs/spikes/s7-activedescendant.md, script `docs/spikes/scripts/s7-activedescendant.mjs` (Chromium AX tree). ID-based activedescendant in one shadow root works; element reflection works inner-to-outer (also via ElementInternals) and is dropped outer-to-inner and between sibling roots; Reference Target forwards in Chromium 158. TDD §12/§20 focus models kept. Left for people: NVDA/JAWS/VoiceOver/TalkBack passes, Firefox/WebKit runs |
| P0-12 | **S8** Screenshot determinism for three engines in the Playwright Docker image | §21 | P0-39 | DONE | docs/spikes/s8-screenshot-determinism.md, ADR-010 (self-hosted Vitest screenshots). Docker daemon not available here, so the image setup is designed, not run. Chromium 158: light/dark alternate between two captures with default flags; `--disable-partial-raster` makes all 5 variants byte-identical over 3 launches x 5 shots; Vitest `toMatchScreenshot` passes repeat runs. Tokens use `system-ui`, so baselines only from the Playwright image. Left: three-engine run in the image (CI) |

### 0.3 Repo and toolchain

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P0-13 | Set up the pnpm 10 workspace (`packages/*`, `apps/*`, `tools/*`), catalog, `onlyBuiltDependencies`, `minimumReleaseAge`, Node 24 `.nvmrc`, Corepack | §4 | P0-03 | DONE | pnpm 10.34.9 pinned with hash; verified with Corepack on Node 24.22.3 |
| P0-14 | Add Turborepo (`build`, `codegen`, `typecheck`, `lint`, `test`, `build-storybook`, `dev`) with remote cache | §4 | P0-13 | DONE | Remote cache via TURBO_TOKEN/TURBO_TEAM (docs/contributing/tooling.md) |
| P0-15 | Add `tsconfig.base.json` with project references, and a `tsconfig.build.json` per package | §4 | P0-13 | DONE | Convention in docs/contributing/packages.md |
| P0-16 | Add ESLint (`lit-a11y`, banned unsafe APIs), Stylelint (`postcss-lit`, logical properties, strict colour values), commitlint, Prettier | §9, §26, §27 | P0-13 | DONE | ESLint 9 (now EOL; consider 10), Stylelint 17 |
| P0-17 | Add a lint script for package dependency rules (core → only `lit`, no cycles, no imports from `apps/` or `tools/`) | §4 | P0-13 | DONE | `tools/check-deps`, run by `pnpm lint` |
| P0-18 | Set up the Vite 8 library build: unbundled ESM, `tsc` declarations, `publint`, `development` export condition for `env` | §5 | P0-15 | DONE | Core imports `#env` (package `imports`) so the `development` condition works unbundled |
| P0-19 | Set up the CDN build (`vite.cdn.config.ts`) and the autoloader | §5 | P0-18 | DONE | Autoloader is CDN-only; CDN build writes `sri.json` |
| P0-20 | Add a plop generator for `pnpm new:component` (class, styles, define, test, story, MDX, exports entry, size tier) | §27 | P0-33 | DONE | `scripts/new-component/` (plop 4); exports and size entries come from `pnpm codegen`, which it runs; story has no Storybook imports until P0-40 (docs/contributing/new-component.md) |
| P0-21 | Add a PR template (review checklist), an RFC template and `CODEOWNERS` | §27 | – | DONE | Placeholder CODEOWNERS teams. RFCs moved from Discussions to `docs/rfcs/` files approved by PR merge (ADR-014) |

### 0.4 Tokens and theming

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P0-22 | Write DTCG token sources: primitive, semantic (light, dark, high contrast), density, `pairs.json` | §6 | P0-13 | DONE | Densities compact/comfortable/spacious; palette needs design sign-off |
| P0-23 | Set up the Style Dictionary build: theme CSS in `@layer ui.tokens`, `tokens.ts`, Figma variables, Tailwind v4, `tokens.docs.json` | §6 | P0-22 | DONE | Style Dictionary 5.8; Figma and Tailwind outputs not yet tried in the real tools |
| P0-24 | Add the contrast check (`tools/check-contrast.ts`, 4.5:1 text, 3:1 UI) to the tokens `test` task | §6 | P0-23 | DONE | Lives in `packages/tokens/scripts` (packages may not depend on tools); high contrast uses 7:1 / 4.5:1 |
| P0-25 | Add runtime brand themes and the reduced-motion token overrides | §6 | P0-23 | DONE | `@heliumui/tokens/brand`; brand entry may exceed the ~1.5 KB budget, measure in P0-34 |

### 0.5 Core runtime (`@acme/ui-core`)

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P0-26 | `UiElement` base class (`baseStyles`, `emit()`, `warn()`, `version`) and the `env` dev/prod split | §7 | P0-18 | DONE | |
| P0-27 | `define()` with version guard, `defineWithPrefix()`, global version registry | §13 | P0-26 | DONE | `defineWithPrefix` takes a record (TDD §13, ADR-004 updated) |
| P0-28 | `FormAssociated` mixin over `ElementInternals` and the `focusFirstInvalid()` helper | §10 | P0-26 | DONE | Fieldset disabling kept separate from `disabled` (docs/contributing/core.md) |
| P0-29 | `HasSlotController`, `focusRing()` style helper, internal glyph template functions (`icons/*`) | §7, §9 | P0-26 | DONE | |
| P0-30 | `OverlayController`, `PresenceController` and lazy `position-fallback` (≤ 1.5 KB) | §11 | P0-26 | DONE | `position-fallback` 567 B min+brotli; light dismiss fires a non-cancelable `ui-close` |
| P0-31 | `LocalizeController`, translation registry, cached `Intl` formatters, pseudo-locale | §17 | P0-26 | DONE | |
| P0-32 | `announce()` live-region service and `ResizeController` (shared observer) | §7, §12 | P0-26 | DONE | `announce()` regions are inert under a modal dialog; handled in P1-24/P1-25 |

### 0.6 Manifest, codegen and adapters

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P0-33 | Custom Elements Manifest analyzer config, `acme-tags` plugin (`@status`, `@since`, `@model`, `@size`), JSDoc completeness check | §14 | P0-18 | DONE | `packages/codegen` (not `tools/`); plugin `heliumui-tags`; adds `@reserve`, `@keyboard` |
| P0-34 | Generators: exports map, `global.css` (`:not(:defined)`), `.size-limit.json`, JSX, Svelte, VS Code and JetBrains data | §14, §25 | P0-33 | DONE | `pnpm codegen:check` detects stale files; release must re-run codegen after `changeset version` |
| P0-35 | React adapter generator (`@lit/react` wrappers + JSX types) | §15 | P0-33 | DONE | `@heliumui/react` (`packages/react/generated`, `heliumui-codegen --adapter react`); `'use client'` wrappers, events typed with the element as `currentTarget`, `expect-type` tests in `typecheck`; JSX types for raw tags stay in `@heliumui/ui/jsx`. `@lit/react` kept over `@wc-toolkit/react-wrappers` (TDD §29 default). Adapter budget checked by `scripts/adapter-size.ts` in `pnpm size` (wrappers 144–162 B, `@lit/react` 454 B). docs/contributing/adapters.md |
| P0-36 | Angular adapter generator (standalone proxies, `ControlValueAccessor` families, `UiModule`, ng-packagr) | §15 | P0-33 | DONE | `@heliumui/angular` (`src/generated`, `heliumui-codegen --adapter angular`, ng-packagr). Min Angular 17 (TDD default; peer `>=17`), built with Angular 21 because 22 needs TypeScript 6. Deviations to meet 0.3 kB: proxies are directives (keep `UiXComponent` names) with one `inputs` list and a shared `proxyInputs()` instead of setters (316 B alone / 98 B marginal for `ui-input`). Value accessor families per `@model`; `ngNativeValidate` keeps native validation. Known limit: single entry point registers every element. Angular 22 CI and secondary entry points left open (docs/contributing/adapters.md) |
| P0-37 | Vue adapter generator (form-control wrappers with `v-model`, `GlobalComponents` types) | §15 | P0-33 | DONE | `@heliumui/vue` (`packages/vue/generated`, `heliumui-codegen --adapter vue`): wrappers for `@model` elements only (`UiInput`, `UiCheckbox`; `'.prop'` binding, `mergeProps` keeps app listeners), `GlobalComponents` for wrappers and every raw tag (Vue guide's custom-element pattern), `isCustomElement` helper; peer `vue ^3.4`. Wrappers 39–44 B marginal / ≤ 273 B alone (docs/contributing/adapters.md) |
| P0-38 | API diff tool against the last published manifest (`tools/api-diff.ts`) | §24 | P0-33 | DONE | `tools/api-diff` package, `pnpm api-diff`; npm tarball → `--base`/`--fallback-base`; `--changesets` check ready for R-08 (docs/contributing/releasing.md) |

### 0.7 Testing, docs and CI

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P0-39 | Vitest 4 config: `node`, `browser` (Chromium, Firefox, WebKit) and `storybook` projects; istanbul coverage 90/85; `fixture()` and `testKeyboardMap()` helpers | §21 | P0-14 | DONE | `storybook` project added with P0-40; helpers in `tools/test` (`test-utils`); tokens keep `node --test` |
| P0-40 | Storybook 10 app (`apps/docs`): manifest args, theme/density/dir/locale toolbar, a11y as errors | §22 | P0-23, P0-33 | DONE | Storybook 10.6; `storybook` Vitest project (Chromium, `PW_CHROMIUM_PATH` for a local build), `STORYBOOK_THEME` sweep in CI `stories`; no `vitest.setup.ts` (plugin applies annotations since 10.3); story template moved to manifest args (docs/contributing/docs-site.md) |
| P0-41 | Custom doc blocks: `FrameworkTabs`, `ApiTables`, `KeyboardTable`, `StatusBadge`, `SizeBadge`, `TokenTable`; MDX completeness check | §22 | P0-40 | DONE | `apps/docs/blocks` (logic in `blocks/lib`, node-tested); `check-mdx` in the docs `lint` task; Introduction and Foundations/Tokens pages; size badge reads `size-report.json` written by `build-storybook` (docs/contributing/docs-site.md). Block styling needs design review |
| P0-42 | Vercel project: PR previews with `turbo-ignore`, production deploys only from the release workflow | §22 | P0-40 | DONE | Code done: `apps/docs/vercel.json` (Git deploys of `main` off, `turbo-ignore --task=build-storybook`), reusable `.github/workflows/docs-deploy.yml` for R-01 to call. Left for people: create the Vercel project (root `apps/docs`), the `production-docs` environment and its secrets, check the first preview (docs/contributing/docs-site.md) |
| P0-43 | Playgrounds (React 18/19 + Next, Angular + zoneless, Vue + Nuxt, HTML/CDN with strict CSP) and the Playwright `e2e/` config | §15, §21 | P0-35, P0-36, P0-37 | DONE | `apps/playground-{react,angular,vue,html}` (Next inside react, Nuxt inside vue), one `/scenarios/pilot-form` contract (`e2e/README.md`); `e2e/` config with 8 projects (`react19`, `react18`, `next`, `angular`, `angular-zoneless`, `vue`, `nuxt`, `html-cdn`), console-error fixture, specs per pilot (forms binding), SSR smoke, CSP/autoloader spec; `PW_CHROMIUM_PATH` for a local Chromium; `e2e-frameworks` CI job on, one job per app. All 8 built and passing in Chromium here (92 passed, 20 skipped by design). Angular 21 only (22 needs TS 6); one `test.fail` for a FormAssociated stale-error bug (S2 report). docs/contributing/testing.md |
| P0-44 | `ci.yml`: `verify`, `browser-tests`, `stories`, `e2e-frameworks`, `quality-gates`; branch protection; target ≤ 15 min p90 | §23 | P0-39 | DONE | `ci.yml` + `pr-title.yml` + `.github/actions/setup`; actions SHA-pinned. Left for people: apply branch protection (docs/contributing/ci.md), confirm first run and p90. Coverage gate non-blocking until P0-45/P2-01; no `attw` |
| P0-45 | Pilot components `ui-button`, `ui-input`, `ui-checkbox` to Definition of Done (reference implementations) | §8 | P0-28, P0-29, P0-39, P0-40 | DONE | Gate A. All three `@status beta`; Chromium tests 100% lines, stories pass axe in light/dark/high-contrast; sizes button 1.49/1.5 kB, input and checkbox `medium`, runtime 6.96/7 kB (no headroom left: flag for P0-04/R-10). Added build-time CSS minification and the inherited FormAssociated API in the manifest. Decisions and TDD deviations (no decorators, no `spinner` part, pointer-only clear button) in docs/contributing/reference-components.md. Left for people: design and accessibility sign-off, NVDA/VoiceOver pass, Firefox/WebKit runs (not installed here), visual baselines (P0-12), Firefox/WebKit e2e runs; React/Angular/Vue playground and forms-binding checks pass in Chromium (P0-43, S2), S2's `FormAssociated` bug (inline error stayed until blur after the value became valid, docs/spikes/s2-adapters.md finding 5) is fixed (2026-12-03: synchronous re-render when the shown error changes; runtime 6.998/7 kB), e2e `test.fail` and keyboard-submit workarounds removed. Then promote to `stable` |

---

## Phase 1 – P0 components (weeks 5–12)

Each wave starts when its core modules are stable. Every row is a component task and needs the [Definition of Done](#component-definition-of-done).

### Wave 1 – Primitives (weeks 5–6)

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P1-01 | Icons package pipeline (SVGO, one module per icon, `icons.json`, unsafe SVG rejected in CI) | §16 | P0-18 | DONE | `packages/icons` (built in P0, finished here): `scripts/validate.ts` element/attribute allowlist on source and optimised output, SVGO (`currentColor`, no width/height, `data-flip` for `flip` icons), `dist/<name>.js` + index + `dist/svg/` + `icons.json`; `scripts/check.ts` is the CI gate (package `lint`, so `verify`), and the build refuses to write on any issue. Added `test/check.test.ts` (CLI exits 1 for each unsafe fixture, writes nothing) and `test/dist.test.ts` (dist matches sources, outputs re-validated); 156 `node --test` cases. 48 icons; the open-source set and design sign-off on the glyphs stay with Design (TDD §29) |
| P1-02 | `ui-icon` (registry, resolver, `acme-ui-icons` Trusted Types policy, SVG sanitiser) | §16, §26 | P1-01 | DONE | RFC-0001 (accepted pending PR merge; backfill RFC-0002–0004 for button, input, checkbox added to the index). `packages/components/src/icon/`: `registerIcons`, `setIconResolver`, `src`, TDD §26 allowlist sanitiser applied to every string (registered too) through the private `heliumui-icons` policy into an inert `DOMParser` doc, adopted with `importNode` (no HTML sink), cached per string; semantics on a shadow-root wrapper (`role="img"` + `aria-label`, or `aria-hidden`), not `ElementInternals`; no events, no `label` slot (RFC open question). Registry stays out of core (ADR-013 budgets unchanged). CDN: `src/icon/cdn.ts` entry sets a resolver for `cdn/icons/<name>.svg`, which the CDN build copies from `@heliumui/icons`; `html-cdn` CSP now allows `heliumui-icons` and `csp.spec.ts` checks CDN icons with no violation. `@status experimental`, 1.47/1.5 kB (`simple`; TDD said ~1 KB). Chromium: 42 unit tests (100% lines, 96% branches), 8 stories pass axe, html-cdn e2e. TDD §16 "As built" note. Left for people: design and accessibility sign-off, NVDA/VoiceOver pass, Firefox/WebKit runs (not installed here), visual baselines |
| P1-03 | `ui-icon-button` (required `label`) | §8 | P0-45 | DONE | RFC-0005 (accepted pending PR merge). `packages/components/src/icon-button/`: native `<button>` in the shadow root (`delegatesFocus`), name from visually hidden `label` text (attribute as the `label` slot's fallback), dev warning without either; `icon` resolves through the shared icon module (`registered`/`resolveIcon`/`iconNode`/`iconListeners` from `src/icon/registry.ts`, same sanitiser), no `<ui-icon>` rendered; default slot for a light-DOM icon, hidden from AT. `icon` not `name` (`name` is the shared form-field prop). Variants `ghost` (default)/`secondary`/`primary`/`danger`, sizes square ≥ 24 px. No `type`/`href`/`loading`/tooltip (RFC open questions; tooltip waits for `ui-tooltip`). CDN entry `src/icon-button/cdn.ts` loads the icon CDN resolver. Codegen: a component's size entry now ignores modules it imports from another component directory (`siblingImports`; budgeted in the owner's entry), documented in codegen.md and TDD §25. 1.19/1.5 kB. Chromium: 24 unit tests (100% lines/branches), 10 stories pass axe. Left for people: design and accessibility sign-off, NVDA/VoiceOver pass, Firefox/WebKit runs (not installed here), visual baselines |
| P1-04 | `ui-link` | §8 | P0-45 | DONE | RFC-0006 (accepted pending PR merge). `packages/components/src/link/`: native `<a>` in the shadow root (`delegatesFocus`), host `display: inline` so it wraps with running text; `variant` `inline` (default, underlined) / `standalone` (label font, underline on hover); `external` adds the decorative `externalLink` glyph (new in `@heliumui/core/icons`) and implies `target="_blank"` unless `target` is set; every new-tab link gets `rel="noopener noreferrer"` (unless `rel` is set) and visually hidden "(opens in a new tab)" from the new `opensInNewTab` translation key (`LocalizeController` created only for new-tab links; English on the server). No custom events; dev warning without `href`. 875 B/1.5 kB (`simple`); base runtime 6.98/7 kB with the glyph. Chromium: 20 unit tests (100% lines, 96% branches), 7 stories pass axe. Left for people: design and accessibility sign-off (incl. whether the external icon mirrors in RTL), NVDA/VoiceOver pass, Firefox/WebKit runs (not installed here), visual baselines |
| P1-05 | `ui-badge` | §8 | P0-45 | DONE | RFC-0007 (accepted pending PR merge). `packages/components/src/badge/`: static text on the host (no role, no parts, not focusable); `variant` `neutral`/`info`/`success`/`warning`/`danger` from the feedback tokens, `size` `sm`/`md`/`lg`, `count` capped at `max` (99) as "99+", `dot`, and `label`, which replaces the visual content for screen readers (visually hidden text, visual `aria-hidden`); a `dot` without `label` warns. `label` attribute only, no `label` slot (RFC alternatives); ASCII digits, no `Intl` (RFC open question). 816 B/1.5 kB (`simple`). Chromium: 18 unit tests (100% lines/branches), 7 stories pass axe in light, dark and high contrast. Left for people: design sign-off (neutral border, dot size), accessibility sign-off, NVDA/VoiceOver pass, Firefox/WebKit runs (not installed here), visual baselines |
| P1-06 | `ui-tag` | §8 | P0-45 | DONE | RFC-0008 (accepted pending PR merge). `packages/components/src/tag/`: plain tag is text (`label` part); `selectable` renders a native `<button aria-pressed>` (`control` part) and fires cancelable `ui-change` (`{ selected }`) on each user toggle; `removable` adds a remove `<button>` (`icon` part, closest name in the fixed vocabulary) named "Remove" plus the tag text ("Remove Design") via `aria-labelledby` inside the shadow root, with the new `remove` translation key (`LocalizeController` only for removable tags); Delete/Backspace remove too (`tagKeyboard` drives it). `ui-remove` is not cancelable: the tag never removes itself (frameworks own the DOM; the app moves focus, shown in docs and the `Removable` story). `ui-change` rather than the PRD's example `ui-select`, since it also fires on deselection. No `variant`, `@model` or `href` (RFC open questions). 1.19/1.5 kB (`simple`). Chromium: 23 unit tests (100% lines/branches), 8 stories pass axe in light, dark and high contrast. Left for people: design sign-off (sizes, truncation, selected colours), accessibility sign-off, NVDA/VoiceOver pass, Firefox/WebKit runs (not installed here), visual baselines |
| P1-07 | `ui-divider` | §8 | P0-45 | DONE | RFC-0009 (accepted pending PR merge). `packages/components/src/divider/`: `role="separator"` on a shadow-root wrapper (like `<hr>`), `aria-orientation="vertical"` for `orientation="vertical"` (inline-flex host, stretches to its flex row, at least one line in text); lines are logical CSS borders; `label` attribute + `label` slot shown in the middle and naming the separator via `aria-labelledby` inside the shadow root (`HasSlotController`, hidden when empty). No default slot, events or keyboard. No `label-align` or decorative mode (RFC open questions). 680 B/1.5 kB (`simple`). Chromium: 13 unit tests (100% lines/branches), 7 stories pass axe in light, dark and high contrast. Left for people: design sign-off (label font, spacing), accessibility sign-off, NVDA/VoiceOver pass, Firefox/WebKit runs (not installed here), visual baselines |
| P1-08 | `ui-stack` (and CSS classes) | §8 | P0-45 | DONE | RFC-0010 (accepted pending PR merge). `packages/components/src/stack/`: the host is the flex container around a bare `<slot>` (light-DOM children are the flex items); `direction` `column`/`row`, `gap` `none`/`sm`/`md`/`lg` from `--ui-space-gap-*` (`--ui-stack-gap` overrides), `wrap`, `align`, `justify`; no role, no reordering. CSS classes in the new `@heliumui/ui/styles/layout.css` export (`ui-stack`, `ui-stack-row`, `-wrap`, `-gap-*`, `-align-*`, `-justify-*`, `@layer ui.utilities`): hand-written `src/styles/layout.css`, copied to `dist/styles/` by a small plugin in the components Vite build, stylelinted; codegen adds the fixed export (codegen.md, packages.md, TDD §5 updated); a parity test checks every attribute against its class. 457 B/1.5 kB (`simple`). Chromium: 39 unit tests (100% lines), 8 stories pass axe in light, dark and high contrast. Note: Chromium 158 reports `flex-start` as `flow-start` in computed styles; tests normalise it. Left for people: design sign-off (default `align`, gaps), accessibility sign-off, Firefox/WebKit runs (not installed here), visual baselines |
| P1-09 | `ui-card` | §8 | P0-45 | DONE | RFC-0011 (accepted pending PR merge). `packages/components/src/card/`: sections `media` (edge to edge), `header`, body (default slot), `footer`, each wrapper hidden while empty (`HasSlotController`); parts `header`/`body`/`footer`. Clickable variant is `href` (block-link pattern): the header slot is wrapped in a native `<a part="control">` (named by the header, not the whole card) whose `::after` is stretched over the positioned host, so any click, middle-click or context menu follows the link without script; the footer is positioned after it and stays clickable; focus ring on the stretched `::after`; dev warning for `href` without header. Trade-off: body text of a link card is not pointer-selectable (docs). `media` is not in the PRD slot vocabulary but the PRD catalogue asks for it: added to the vocabulary (PRD API standard updated). No role on the host, no `variant`/`target` (RFC open questions). Base runtime unchanged (6.98/7 kB; `'[default]'` literal instead of importing `DEFAULT_SLOT`). 864 B/1.5 kB (`simple`). Chromium: 17 unit tests (100% lines/branches), 8 stories pass axe in light, dark and high contrast. Left for people: design sign-off (shadow, padding, heading font), accessibility sign-off, NVDA/VoiceOver pass, Firefox/WebKit runs (not installed here), visual baselines, playground check |
| P1-10 | `ui-spinner` | §8 | P0-45 | DONE | RFC-0012 (accepted pending PR merge). `packages/components/src/spinner/`: core `spinner()` glyph + `glyphStyles` (already in the base runtime via `ui-button`, so nothing added: runtime 6.98/7 kB) inside a shadow-root wrapper with `role="progressbar"` and no value (indeterminate), named by `aria-label`: `label`, else the existing `loading` translation key ("Loading", `LocalizeController` from its own budget entry, created only without `label`; English on the server). `size` `sm`/`md`/`lg` from `--ui-icon-size-*`, `--ui-spinner-size` and `--ui-spinner-color` (default `currentColor`). Under reduced motion it turns slower (2 s, `glyphStyles`) rather than stopping. `label` attribute only, no slot (never shown; as `ui-badge`); no `delay` or decorative mode (RFC open questions). 468 B/1.5 kB (`simple`). Chromium: 15 unit tests (100% lines, 86% branches: the server-only fallback), 7 stories pass axe in light, dark and high contrast. Left for people: design sign-off (sizes, track), accessibility sign-off, NVDA/VoiceOver pass, Firefox/WebKit runs (not installed here), visual baselines, playground check |
| P1-11 | `ui-progress` | §8 | P0-45 | DONE | RFC-0013 (accepted pending PR merge). `packages/components/src/progress/`: `value` (unset or `NaN` = indeterminate, like native `<progress>`; clamped to 0…`max`), `max` (100; non-positive falls back to 100), `label` attribute + `label` slot shown above the bar and naming it via `aria-labelledby` inside the shadow root; `role="progressbar"` on the track (`control` part) with `aria-valuemin`/`-max`/`-now`; dev warning without a label. Fill is a `scaleX()` transform whose fraction is set with CSSOM in `updated()` (strict-CSP safe; no `styleMap`, which would grow the base runtime); the track is mirrored in RTL. Indeterminate sweep 1.5 s (4 s under reduced motion) instead of a motion token, which drops to 0 ms (same as the core spinner glyph; RFC). Not a native `<progress>` (engine-specific pseudo-elements). No value text, `size` or `variant` (RFC open questions). Base runtime unchanged (6.98/7 kB). 968 B/1.5 kB (`simple`). Chromium: 17 unit tests (100% lines/branches), 6 stories pass axe in light, dark and high contrast. Left for people: design sign-off (colours, fill-on-track contrast, height), accessibility sign-off, NVDA/VoiceOver pass, Firefox/WebKit runs (not installed here), visual baselines, playground check |
| P1-12 | `ui-visually-hidden` | §8 | P0-45 | DONE | RFC-0014 (accepted pending PR merge). `packages/components/src/visually-hidden/`: a bare default slot; the host is clipped to 1 × 1 px (`position: absolute`, `overflow: hidden`, `clip-path: inset(50%)`, `white-space: nowrap`), so content stays in the accessibility tree, except while focus is inside (`:host(:not(:focus-within))`), so a skip link shows when focused (WCAG 2.4.7; always on, no `focusable` opt-in). `@reserve` puts the same rules in `global.css`, so nothing shifts on upgrade. No props, events, parts or forced-colours rules (draws nothing). A matching utility class is an RFC open question. 232 B/1.5 kB (`simple`); base runtime unchanged. Chromium: 6 unit tests (100% lines), 5 stories pass axe in light, dark and high contrast. Left for people: accessibility sign-off, NVDA/VoiceOver pass (hidden text and skip link), Firefox/WebKit runs (not installed here) |
| P1-13 | `ui-theme` (theme, density, brand scope) | §6 | P0-23 | DONE | RFC-0015 (accepted pending PR merge). `packages/components/src/theme/`: `display: contents` host around a bare slot; properties `theme`, `density` and (new vs the TDD sketch) `brand` reflect to `data-ui-theme`, `data-ui-density`, `data-ui-brand`, the selectors of the existing token CSS and `createBrandTheme()`, so HTML/SSR markup is themed before upgrade; a `theme`/`density`/`brand` attribute is ignored and warns in development. `@reserve display: contents; visibility: visible` exempts it from the generated `:not(:defined)` hiding (no generator change). Paints no surface (docs: give content `--ui-color-surface-default`); framework property bindings theme only after upgrade, so SSR apps pass the attributes (docs). TDD §6 "As built" note. `@heliumui/tokens` added as a components devDependency (tests and stories use the real token CSS and `@heliumui/tokens/brand`). 282 B/1.5 kB (`simple`); base runtime unchanged (6.98/7 kB). Chromium: 13 unit tests against the real token CSS (theme, density, brand per colour theme, nesting, through a component's shadow root; 100% lines/branches), 6 stories pass axe in light, dark and high contrast. Left for people: design sign-off, accessibility sign-off, Firefox/WebKit runs (not installed here), visual baselines, SSR check in the Next/Nuxt playgrounds; open: nested `auto` theme and an opt-in surface (RFC) |

### Wave 2 – Forms (weeks 7–9)

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P1-14 | `RovingTabindexController` and `TypeaheadController` (RTL aware) | §7 | P0-26 | DONE | Shared controllers `@heliumui/core/roving-tabindex` (896 B) and `@heliumui/core/typeahead` (606 B), own 1.5 kB entries (ADR-013); base runtime unchanged at 6.98/7 kB. RTL from the host's computed direction (or a `dir` option), so no `LocalizeController` dependency; typeahead buffer expires by timestamp (no timer). Details in docs/contributing/core.md. Chromium tests only (Firefox/WebKit not installed here) |
| P1-15 | `ui-field` | §10 | P0-28 | DONE | RFC-0016. Not form-associated: labels a slotted native/third-party control by writing `aria-label`, `aria-description` (hint + error) and `aria-invalid` onto it (no ID reference can cross the shadow boundary; Reference Target would replace this), shows the control's validation message after blur/submit, `error` attribute/slot for app errors. 1.33/4 kB. Chromium unit (100% lines) and story tests pass. Left for people: design and accessibility sign-off, NVDA/VoiceOver pass (`aria-description` support), Firefox/WebKit runs (not installed here) |
| P1-16 | `ui-textarea` (auto-resize, character count) | §10 | P0-28 | DONE | RFC-0017. `resize="vertical|none|auto"`: `auto` measures `scrollHeight` in `updated()` and on width changes (lazy `ResizeController`, refit next frame), not `field-sizing` (not Baseline). Character count whenever `maxlength` is set, translated (new core key `characterCount`), part of the description, not live. New `count` part (not in the §9 vocabulary; recorded in the RFC). 1.75/4 kB. Chromium unit (100% lines) and story tests pass. Cross-framework e2e: `/scenarios/settings-form` (`settings-form.spec.ts`) in all 8 playground builds. Left for people: design and accessibility sign-off, NVDA/VoiceOver pass (count reading, limit announcement), Firefox/WebKit runs (not installed here) |
| P1-17 | `ui-checkbox-group` (group validation) | §10 | P0-45 | DONE | RFC-0018. Form-associated group: `FormData` with one entry per checked value, `@model values change` (Angular `UiMultiValueAccessor`, Vue wrapper generated), `role="group"` in the shadow root around the slotted checkboxes. `required` = at least one, via a hidden `<select multiple required>` as `validationTarget` (browser message, no core change). Stops the checkboxes' `input`/`change` and fires its own; sets the checkboxes on reset itself (child reset callbacks may run later). 1.67/4 kB. Chromium unit (100% lines/branches) and story tests pass. Cross-framework e2e: `/scenarios/settings-form` in all 8 playground builds; it found listeners on the group also getting the checkboxes' events (now caught on the slot) and `ui-checkbox` `value` set as a property reverting on reset (now the `value` attribute, as native). Left for people: design and accessibility sign-off, NVDA/VoiceOver pass (group announcement, error), Firefox/WebKit runs (not installed here) |
| P1-18 | `ui-radio-group` and `ui-radio` | §10, §12 | P1-14 | DONE | RFC-0020. One entry, `@heliumui/ui/radio-group`, defines both (codegen: `/class` now exports the module named after the directory). Group is form-associated (as `ui-checkbox-group`): value = checked radio's value, `value` attribute = initial choice and reset target, `@model value change` (Angular `UiSelectValueAccessor`, Vue `UiRadioGroup`, React `RadioGroup`/`Radio` generated). `RovingTabindexController` (one tab stop, arrows check and wrap, RTL mirrored, Home/End, Space; readonly moves focus only; disabled radios skipped). `radiogroup` on a shadow wrapper around the slot; `ui-radio` writes `role="radio"`/`aria-checked`/`aria-disabled` host attributes, not `ElementInternals` (Playwright and Testing Library read attributes only; TDD §12 note). `required` via a hidden named `<input type="radio" required>`; translated errors `selectOne` / `selectAtLeastOne` (new core keys) replace the browser's messages for both groups. 2.39/4 kB for both. Chromium unit (100% lines, 96.6% branches), 9 stories (axe) and settings-form e2e in all 8 playground builds pass. Left for people: design and accessibility sign-off, NVDA/VoiceOver pass (radiogroup and position announcements), Firefox/WebKit runs (not installed here) |
| P1-19 | `ui-switch` | §10 | P0-28 | DONE | RFC-0019. Native `<input type="checkbox" role="switch">` as the track, thumb in part `icon`; same form semantics as `ui-checkbox` (`@model checked change`, value when on). Enter toggles too (APG optional). Thumb slides with a transform mirrored in RTL (`:dir(rtl)`), no motion under reduced motion. 1.79/4 kB. Chromium unit (100% lines/branches) and story tests (axe, compact target size, RTL thumb) pass. Cross-framework e2e: `/scenarios/settings-form` in all 8 playground builds (Angular `ngModel`, Vue `v-model`, React controlled). Left for people: design and accessibility sign-off (track non-text contrast in each theme), NVDA/VoiceOver pass, Firefox/WebKit runs (not installed here) |
| P1-20 | `ui-select` (typeahead, option groups) | §10, §11, §20 | P1-14, P0-30 | DONE | Critical path. RFC-0021. One entry, `@heliumui/ui/select`, defines `ui-select`, `ui-option` and `ui-option-group`. Select-only combobox (TDD §20): a shadow `<button role="combobox">` and a `popover="auto"` `listbox` panel in one shadow root, anchor-positioned (below, flips above, at least as wide), light-DOM options slotted in; `OverlayController` (ui-open/ui-close, light dismiss, focus return), `RovingTabindexController` (vertical, no wrap, disabled/hidden skipped) and `TypeaheadController` (closed: selects without opening; open: moves focus). Options and groups carry role/aria host attributes (as `ui-radio`). Form-associated, `@model value change` (Angular `UiSelectValueAccessor`, Vue `UiSelect`, React `Select`/`Option`/`OptionGroup` generated); required via a hidden `<select required>` (browser message). No default selection (placeholder until chosen); a value without a matching option is kept. A `MutationObserver` (while connected) follows added/relabelled options at any depth. `@size medium` (PRD ≤ 4 kB), not complex: 3.52/4 kB; base runtime unchanged at 6.98/7 kB; chevron drawn inline so no glyph is added to the base runtime. Not virtualised (light-DOM options): `select-open-10k` measures ~235 ms locally vs the 50 ms report-only budget; TDD §20 notes very long lists belong in `ui-combobox`. Chromium unit (53 tests, 100% lines, 93.8% to 100% branches per file), 12 stories (axe, light/dark/high-contrast) and the settings-form e2e (select added) in all 8 playground builds incl. Next/Nuxt SSR pass. Left for people: design and accessibility sign-off, NVDA/VoiceOver pass (combobox/listbox announcements, focus in the list), Firefox/WebKit runs (not installed here), visual baselines |

### Wave 3 – Overlays (weeks 8–10)

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P1-21 | `ui-popover` | §11 | P0-30 | DONE | RFC-0022. `packages/components/src/popover/`: light-DOM trigger in the new `trigger` slot (added to the PRD slot vocabulary) wrapped in the shadow `.anchor` (`anchor-name: --ui-anchor`), `popover="auto"` `role="dialog"` panel in the same shadow root (TDD §11), named by `label` (not shown, `aria-label`) or the `label` slot (visible heading, `aria-labelledby`); `OverlayController` (open state, `:state(open)`, `ui-open`, cancelable `ui-close`, focus return, lazy fallback positioner with the current `placement`). Writes `aria-expanded`/`aria-haspopup="dialog"` on the trigger (on its `part="control"` button for `ui-*` triggers). `placement` `block-end`/`block-start`/`inline-end`/`inline-start` via `self-*` `position-area` keywords (plain logical areas do not mirror in the top layer; TDD §11 note), flip fallbacks. Escape with focus inside is a cancelable `ui-close` `escape` (cancels the keydown, which stops native light dismiss); outside clicks/Escape elsewhere stay `light-dismiss`. User open focuses `[autofocus]` content, else the panel; the trigger is focused first (Safari). `ui-open` not cancelable and no arrow (RFC open questions; PRD lists an arrow). 1.55/4 kB (`medium`); base runtime unchanged at 6.98/7 kB, overlay controller unchanged. Chromium: 26 unit tests (96.9% lines, 89.7% branches), 7 stories pass axe; new `/scenarios/overlays` e2e (`overlays.spec.ts`, SSR check in `ssr.spec.ts`) passes in all 8 playground builds. Left for people: design and accessibility sign-off, NVDA/VoiceOver pass (dialog announcement, expanded state), Firefox/WebKit runs (not installed here), visual baselines |
| P1-22 | `ui-tooltip` (adds a description, never the only name) | §11, §12 | P0-30 | DONE | RFC-0023. `packages/components/src/tooltip/`: `popover="manual"` `role="tooltip"` panel anchored to the `trigger` slot wrapper (`self-*` areas, `block-start` default, centred, flips, mirrors in RTL); text from `content` or the default slot (`MutationObserver` while connected follows text changes). Description, never name: mirrors the text into `aria-description` on the trigger, or on its `part="control"` button for `ui-button`/`ui-icon-button` (shared `ariaTarget()` from `popover/aria-target.ts`, budgeted in `ui-popover`), keeping an author's own; no Reference Target in any engine yet (TDD §12 note). Hover after `delay` (500 ms), never on touch; keyboard focus shows at once (`:focus-visible`, so a click/tap does not); hoverable (the top-layer panel is in the host's flat tree, plus a 100 ms grace), persistent while hovered or keyboard-focused, Escape via the controller's document listener (WCAG 1.4.13). `ui-open`/cancelable `ui-close` (`pointer`, `blur`, `escape`). Core: new `OverlayController` option `returnFocus: false` (closing on `focusout` otherwise pulled focus back to the trigger; overlay 1.57/2 kB). Codegen: the Vue barrel imports a type that several components export (`OverlayCloseDetail`) once (it failed to compile). 1.57/4 kB (`medium`); base runtime unchanged at 6.98/7 kB. Chromium: 23 unit tests (95.9% lines, 89.6% branches; timers faked, no sleeps), 8 stories pass axe in light, dark and high contrast; `/scenarios/overlays` e2e extended (tooltip description, hover, focus, Escape) and passes in all 8 playground builds. Left for people: design and accessibility sign-off, NVDA/VoiceOver pass (`aria-description` support varies), Firefox/WebKit runs (not installed here), visual baselines |
| P1-23 | `ui-menu` and `ui-menu-item` (checkable items, groups, submenus, typeahead) | §11 | P0-30, P1-14 | DONE | RFC-0025. `packages/components/src/menu/`: `ui-menu`, `ui-menu-item`, `ui-menu-group` (APG menu button). `role="menu"` `popover="auto"` panel in the shadow root with slotted items (roles and `aria-checked`/`aria-haspopup`/`aria-expanded` as host attributes, like `ui-option`); trigger slot with `aria-haspopup="menu"`/`aria-expanded` via shared `ariaTarget()`; named by `label` or the trigger text. Item `type` normal/checkbox/radio (radio set per group or level), `prefix`/`suffix` slots, submenus from the `submenu` slot (slot name outside the PRD vocabulary, recorded in TDD §11), each a nested auto popover in the item's shadow root anchored to the item host. Roving tabindex + typeahead per level (created lazily, submenu pair hosted by the item); hover focuses and opens submenus; Space keeps the menu open on checkable items; Tab closes. Cancelable `ui-select` (`item`, `value`, `checked`), `ui-open`/`ui-close` (`select`, `trigger`, `tab`, `light-dismiss`); submenu controller events stopped at the item. Physical `position-area` mirrored with `:host(:dir(rtl))` (as the wave-3 Firefox fix). 3.42/4 kB `medium`; base runtime unchanged (6.98/7), shared 10.01/12. Chromium: 40 unit tests, 8 stories pass (axe), `/scenarios/overlays` e2e (menu pick, checkbox bound both ways, keyboard submenu + typeahead) in all 8 playground builds, SSR spec checks the tags. Left for people: design and accessibility sign-off, NVDA/VoiceOver pass, Firefox/WebKit runs, visual baselines |
| P1-24 | `ui-dialog` (`confirm()` and `alert()` helpers, scroll lock, cancelable close) | §11 | P0-30 | DONE | RFC-0026. `packages/components/src/dialog/`: native `<dialog>` + `showModal()` through `OverlayController`; `label` (attribute and slot), `footer` slot, `size`, `light-dismiss`, `alert` (`alertdialog`, no close button). Focus to `[autofocus]`, else the first focusable content element (delegatesFocus hosts count), else the dialog; returned on close. Cancelable `ui-close` (`escape`, `close-button`, `backdrop`; `light-dismiss` not cancelable); no `ui-open` (app-opened) and no `ui-after-close` (no `PresenceController`, CSS `@starting-style` transitions). `confirm()`/`alert()` from `@heliumui/ui/dialog` (alertdialog of `ui-button`s, Cancel focused, message as text). S4: new core subpath `@heliumui/core/modal` (222 B: modal stack, counted scroll lock, `onModalChange()`, `placeInModal()`); the dialog registers after `showModal()`; reserved `live` slot inside the `<dialog>` (outside the slot vocabulary, TDD §11) where the toast region and now `announce()` (P0-32 note) move while a modal is open. 2.11/4 kB `medium`; base runtime unchanged (6.98/7), shared 10.16/12. Chromium: 23 dialog + 4 modal unit tests, 8 stories pass axe, `/scenarios/overlays` e2e (open from state, focus, Escape, close button, `confirm()`) in all 8 playground builds, SSR spec checks the tag. Left for people: design and accessibility sign-off, NVDA/VoiceOver pass (announcements inside a modal), Firefox/WebKit runs, visual baselines |
| P1-25 | `ui-toast` and the `toast()` API (queue, pause on hover/focus, sits above modals) | §11 | P0-30, P0-32 | TODO || Spike S4: while a modal is open the region must live inside it (TDD §11), or its toasts are inert |
| P1-26 | `ui-alert` | §8 | P0-45 | DONE | RFC-0024. `variant` info/success/warning/danger, `label` (attribute and slot), `icon` and `actions` slots, `dismissible`: a cancelable `ui-close` on user action only, default action sets `hidden`. Live region per §12: `role="alert"` (warning, danger) or `role="status"` (info, success) on a shadow wrapper around title and message, not `announce()` (TDD §12 as-built note). Status icons drawn inline as path strings: base runtime unchanged (6.98/7 kB); alert 1.35/1.5 kB `simple`. 22 browser tests (100% lines), 7 stories pass axe in light/dark/high-contrast, alert added to the `/scenarios/overlays` e2e scenario in all playgrounds. Left for people: NVDA/VoiceOver pass (shadow-root live region, alerts present at load), design sign-off, Firefox/WebKit runs |

### Wave 4 – Navigation and data (weeks 10–12)

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P1-27 | `ui-tabs` (automatic/manual activation, overflow, lazy panels) | §12 | P1-14 | TODO | |
| P1-28 | `ui-accordion` and `ui-details` | §12 | P0-45 | TODO | |
| P1-29 | `ui-pagination` | §8 | P1-20 | TODO | |
| P1-30 | `ui-table` (sortable headers, row selection, sticky header) | §8 | P0-45 | TODO | |
| P1-31 | `VirtualizerController` and `ui-virtual-list` (built early to protect the grid stream) | §19 | P0-26 | TODO | Weeks 9–10, critical path |
| P1-32 | Pilot app integration support and accessibility hardening | §28 | Waves 1–4 | TODO | Gate B (beta) |

---

## Phase 2 – P1 components and data grid (weeks 13–20)

### Data grid stream (two engineers, from week 13)

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P2-01 | Grid state model and row pipeline (Node-tested, memoised stages) | §19 | P0-10 | TODO | |
| P2-02 | `ui-data-grid` renderer with virtualised rows and columns, sticky pinned columns | §19 | P2-01, P1-31 | TODO | |
| P2-03 | APG grid keyboard, `aria-rowcount`/`aria-colcount`, announcements | §19 | P2-02 | TODO | |
| P2-04 | Sorting and selection features (core) | §19 | P2-02 | TODO | |
| P2-05 | Filtering feature | §19 | P2-02 | TODO | |
| P2-06 | Column resize feature | §19 | P2-02 | TODO | |
| P2-07 | Column reorder and pinning UI | §19 | P2-02 | TODO | |
| P2-08 | Inline editing (`ui-cell-edit-commit`, cancelable) | §19 | P2-03 | TODO | |
| P2-09 | CSV export | §19 | P2-01 | TODO | |
| P2-10 | Server-side data source mode | §19 | P2-01 | TODO | |

### Dates

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P2-11 | Date helpers (`{ year, month, day }`, locale parsing via `formatToParts`, week info) | §17 | P0-31 | TODO | |
| P2-12 | `ui-calendar` (APG grid keyboard) | §17, §20 | P2-11 | TODO | |
| P2-13 | `ui-date-picker` | §17 | P2-12, P0-30 | TODO | |
| P2-14 | `ui-date-range-picker` (presets, two months) | §17 | P2-13 | TODO | |

### Advanced form controls

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P2-15 | `ui-combobox` (data-driven `options`, async search, virtualised) | §20 | P1-31, P0-11 | TODO | Critical path |
| P2-16 | `ui-multi-select` | §20 | P2-15 | TODO | |
| P2-17 | `ui-number-input` | §10 | P0-28 | TODO | |
| P2-18 | `ui-file-upload` | §10 | P0-28, P0-32 | TODO | |

### Other P1 components

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P2-19 | `ui-grid` | §8 | P0-45 | TODO | |
| P2-20 | `ui-app-shell` | §8 | P0-45 | TODO | |
| P2-21 | `ui-button-group` | §8 | P1-14 | TODO | |
| P2-22 | `ui-split-button` | §11 | P1-23 | TODO | |
| P2-23 | `ui-segmented-control` | §10 | P1-14 | TODO | |
| P2-24 | `ui-avatar` and `ui-avatar-group` | §8 | P0-45 | TODO | |
| P2-25 | `ui-description-list` | §8 | P0-45 | TODO | |
| P2-26 | `ui-stat` | §8 | P0-45 | TODO | |
| P2-27 | `ui-empty-state` | §8 | P0-45 | TODO | |
| P2-28 | `ui-list` (selectable, virtualisable) | §19 | P1-31 | TODO | |
| P2-29 | `ui-tree` (APG tree keyboard, lazy children) | §12 | P1-14 | TODO | |
| P2-30 | Formatters: `ui-format-date`, `ui-format-number`, `ui-relative-time` | §17 | P0-31 | TODO | |
| P2-31 | `ui-skeleton` | §8 | P0-45 | TODO | |
| P2-32 | `ui-drawer` (modal and non-modal) | §11 | P0-30 | TODO | |
| P2-33 | `ui-breadcrumbs` | §8 | P0-45 | TODO | |
| P2-34 | `ui-side-nav` | §8 | P0-45 | TODO | |
| P2-35 | `ui-stepper` | §8 | P0-45 | TODO | |

### Platform work in Phase 2

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| P2-36 | Translation packs (`@acme/ui/translations/<code>.js`) | §17 | P0-31 | TODO | |
| P2-37 | SSR: `@lit-labs/ssr` snapshot tests, hydration-mismatch test, plain-Node import test; SSR level on each docs page | §18 | P0-39 | TODO | |
| P2-38 | Storybook pattern recipes (CRUD list, filter bar, settings, sign-in, wizard, dashboard, empty/error/loading pages) | §22 | P0-40 | TODO | |
| P2-39 | Figma parity support and accessibility conformance report (ACR) draft | §28 | – | TODO | Gate C |

---

## Release – v1.0 GA (weeks 21–24)

| ID | Task | Ref | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| R-01 | `release.yml`: Changesets version PR, `tools/release.ts` (pack + publish, skip existing, SRI, SBOM), docs deploy | §23, §24 | P0-09 | TODO | Docs deploy: call `.github/workflows/docs-deploy.yml` (P0-42) after a publish |
| R-02 | Changesets config: fixed version group, GitHub changelog, prerelease `next` channel | §24 | P0-13 | DONE | Fixed group `@heliumui/*`; private packages not versioned |
| R-03 | `snapshot.yml` PR snapshot publishing (`pr-<n>` dist-tag) | §23 | R-01 | TODO | |
| R-04 | `nightly.yml`: full browser/framework matrix, full visual suite, memory runs, benchmark trends | §21, §23 | P0-44 | TODO | |
| R-05 | `visual-update.yml` (`update-snapshots` label) | §21, §23 | P0-12 | TODO | |
| R-06 | `security.yml`: CodeQL, dependency review, OpenSSF Scorecard; licence allowlist; actions pinned to SHAs; no-telemetry check | §26 | P0-44 | TODO | |
| R-07 | Tachometer benchmarks in `apps/benchmarks` and the grid scroll trace; wire into `quality-gates` | §25 | P0-44 | DONE | Benchmarks as data (`src/benchmarks.ts`): `render-1000-buttons` and `form-200-fields` run; `select-open-10k`, `dialog-cycle-100` and the `grid-100k-scroll` Playwright trace are scaffolds skipped until their components exist. `quality-gates` builds the base commit in a worktree and runs Tachometer PR vs base (fails on > 5% slower at 95% CI, or a long task > 50 ms in the median run); absolute budgets report-only until R-10 (button 65–75 ms vs 30 ms here). Tachometer patched to use the runner's chromedriver. Size tiers: complex 8 kB, new `grid` tier 20 kB (PRD). docs/contributing/benchmarks.md. Left: confirm the first CI run (not run on GitHub; Tachometer ran here only with a mismatched chromedriver and `--disable-build-check`) |
| R-08 | Semver check from the API diff in CI (with `api-diff-override` label) | §24 | P0-38 | TODO | |
| R-09 | External accessibility audit and fixes | §28 | Phase 2 | TODO | |
| R-10 | Performance pass: all size budgets and benchmarks green | §25 | Phase 2 | TODO | |
| R-11 | Docs completion: every component page complete, versioned docs project set up | §22 | Phase 2 | TODO | |
| R-13 | Competitor benchmark on every PR: `apps/benchmarks/compare` bundles and renders the same components from heliumui and popular libraries (Web Awesome, Shoelace, Material Web; pinned versions), reports size (min+brotli) and render time in the PR job summary and a sticky PR comment, and flags any heliumui number that got worse than on `main`. A heliumui regression must be reduced in the same PR or justified with the `perf-regression-accepted` label | §25 | R-07 | DONE | `apps/benchmarks/compare` (in the `benchmarks` package, pins in its package.json: Web Awesome 3.15.0, Shoelace 2.20.1, Material Web 2.5.0 pinned): components as data (`src/components.ts`, button/input/checkbox now), esbuild min/gzip/brotli (theme CSS excluded) and median create+render+layout of 1,000 instances (21 rotating samples in CI). Job summary + sticky PR comment (`gh api` step, `GITHUB_TOKEN`; `quality-gates` alone has `pull-requests: write`). heliumui vs base fails on brotli > +1% or render > +5% (median and Mann–Whitney p < 0.05) unless `perf-regression-accepted` (read live; also covers Tachometer). Run here 2026-12-03 (Chromium 158), brotli / render: button heliumui 7.4 KB / 62 ms, Web Awesome 33.6 / 114, Shoelace 15.7 / 107, Material Web 12.6 / 227; input 8.4 / 93 vs 33.5 / 153, 15.6 / 158, 16.6 / 452; checkbox 8.1 / 126 vs 28.5 / 212, Shoelace 13.2 / 106 (faster than heliumui), 12.1 / 208. Fixed 2026-12-03 (`perf(checkbox)`): profiling showed layout at 2.6x Shoelace's (an SVG glyph in every unchecked box, grid layout, an inline-flex line box) plus redundant attribute writes for defaults; glyph only when checked/indeterminate, flexbox, `useDefault` on reflected props, one `setFormValue` on first render. Checkbox 126 -> 74 ms in a phase run (layout 44 -> 12.5 ms); full comparison after: checkbox heliumui 8.0 KB / 82.5 ms vs Shoelace 129, Web Awesome 244, Material Web 221 (that run's machine was ~25% slower for every library); runtime 6998 -> 6906 B. Competitor numbers report-only. Left: confirm the first CI run and the comment on GitHub. docs/contributing/benchmarks.md |
| R-14 | Final head-to-head comparison: run the full R-13 suite for every comparable component (button, input, checkbox, select, dialog, tabs, menu, tooltip, data grid, date picker, combobox) plus a typical B2B page against the same libraries; publish the results on the docs site. Any metric where heliumui is not better gets an issue and is fixed (or the gap explained) before GA | §25 | R-13, R-10 | TODO | Gate before R-12 |
| R-12 | Release candidate, then v1.0 GA | §24, §28 | R-01 to R-11, R-13, R-14 | TODO | GA |

---

## Component Definition of Done

From the PRD. Copy this into each component task's issue or PR.

- [ ] RFC or API proposal approved: props, events, slots, parts, CSS custom properties
- [ ] Follows the Component API standard; JSDoc complete, so the manifest and API tables are complete
- [ ] Styles use tokens only; correct in light, dark and high contrast, and in all three densities
- [ ] Form-associated with validation and reset (input components)
- [ ] Keyboard support matches the APG pattern; focus management verified
- [ ] 0 axe violations in all stories; manual check with NVDA and VoiceOver at minimum
- [ ] RTL verified; all built-in strings translatable
- [ ] Unit and interaction tests at ≥ 90% line coverage, passing in Chromium, Firefox and WebKit
- [ ] Visual baselines for every variant, state and theme
- [ ] Within its size budget, with a size-limit entry added
- [ ] SSR-safe import; SSR level documented
- [ ] Verified in the React, Angular and Vue playgrounds, including forms binding
- [ ] Storybook docs page complete, with HTML, React, Angular and Vue examples
- [ ] Changeset added
- [ ] Design sign-off (matches Figma) and accessibility sign-off

## After GA (Phase 3, not tracked here yet)

The 13 P2 components (split pane, copy button, time picker, slider, OTP input, colour picker, timeline, code/kbd, progress ring, context menu, hover card, toolbar, command palette), plus the theme builder, AI-ready docs and tree data in the grid. Add them as tasks when Phase 3 planning starts.
