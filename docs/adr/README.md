# Architecture decision records

Decisions that shape `@heliumui/*` are recorded here in [MADR 4](https://adr.github.io/madr/) format. The technical design (`wiki/TDD Lightweight Framework-Agnostic Component Library.md`) and the PRD (`wiki/PRD Lightweight Framework-Agnostic Component Library.md`) remain the detailed reference; each ADR links the TDD sections (§N) and PRD requirement IDs it settles.

## Index

| ADR | Title | Status | Main references |
| --- | --- | --- | --- |
| [ADR-001](0001-shadow-dom-encapsulation.md) | Shadow DOM by default, styled through tokens, custom properties and `::part()` | accepted | TDD §2, §8, §9, §12; `NFR-A11Y-5` |
| [ADR-002](0002-form-associated-custom-elements.md) | Every input is a form-associated custom element (`ElementInternals`) | accepted | TDD §10; PRD API standard "Forms" |
| [ADR-003](0003-top-layer-overlays-and-anchor-positioning.md) | Overlays use `<dialog>` and the Popover API, CSS anchor positioning, lazy JS fallback | accepted | TDD §11; spike S4; `NFR-A11Y-2` |
| [ADR-004](0004-registration-entry-points-and-custom-prefixes.md) | Defining entry per component plus class-only entry for prefixes and scoped registries | accepted | TDD §5, §13; spike S3; `FR-PKG-3` |
| [ADR-005](0005-custom-elements-manifest-as-single-source-of-truth.md) | Custom Elements Manifest is the single source of truth | accepted | TDD §14, §15, §24; `FR-FW-2` |
| [ADR-006](0006-static-token-driven-styles.md) | Tokens as CSS custom properties; static constructable stylesheets; no runtime CSS-in-JS | accepted | TDD §6, §9; `FR-THEME-1..6` |
| [ADR-007](0007-esm-only-es2022-output.md) | ESM only, ES2022, no polyfills | accepted | TDD §4, §5; `FR-PKG-1`, `NFR-COMPAT-1..3` |
| [ADR-008](0008-in-house-data-grid-model-engine.md) | The data grid model uses the in-house engine, not `@tanstack/table-core` | accepted | TDD §19, §25, §29; spike S6 |
| [ADR-009](0009-lit-as-the-authoring-library.md) | Components are authored with Lit 3, not Stencil | accepted | TDD §2, §29; spike S1 |
| [ADR-010](0010-self-hosted-vitest-visual-tests.md) | Visual regression tests are self-hosted Vitest screenshots taken in the Playwright image | accepted | TDD §21, §29; spike S8 |
| [ADR-011](0011-in-house-virtualizer-controller.md) | Long lists use an in-house `VirtualizerController`, not `@lit-labs/virtualizer` | accepted | TDD §19, §20, §29 |
| [ADR-012](0012-static-properties-instead-of-decorators.md) | Components declare reactive properties with `static properties`, not decorators | accepted | TDD §2, §8, §29 |
| [ADR-013](0013-runtime-budget-base-runtime-and-shared-controllers.md) | The 7 kB runtime budget covers the base runtime; shared controllers have their own budgets | accepted | TDD §7, §25, §29; PRD NFR-PERF |
| [ADR-014](0014-rfcs-as-files-approved-by-pull-request.md) | RFCs are Markdown files in `docs/rfcs/`, approved by merging their pull request | accepted | TDD §27; PRD "Contribution model", Definition of Done |

Phase 0 spikes S1–S8 (TDD §28) each end in a new ADR or a short report. Spikes S3 and S4 validate ADR-004 and ADR-003; they do not reopen them. Open technical decisions in TDD §29 (authoring library, React wrapper generator, grid engine, virtualiser, visual testing tool, decorators, minimum Angular version) get their own ADRs as they are settled.

## Adding an ADR

1. Copy [`template.md`](template.md) to `NNNN-kebab-case-title.md` using the next free number.
2. Start with `status: proposed`. Link the PRD requirement IDs and TDD sections involved.
3. Open a pull request; the ADR is `accepted` when the PR merges with the reviewers in `.github/CODEOWNERS`.
4. Any decision that changes the TDD gets a new ADR, and the TDD is updated in the same pull request (TDD §27).
5. Never rewrite an accepted ADR's decision. Supersede it: set the old one to `superseded by [ADR-NNNN](…)` and add a row here.

Status values: `proposed`, `accepted`, `rejected`, `deprecated`, `superseded by ADR-NNNN`.

## Naming

The PRD and TDD use `@acme/*` placeholders. ADRs use the real names decided in P0-03 (see TDD §1): `@heliumui/core`, `@heliumui/ui`, `@heliumui/tokens`, `@heliumui/icons`, `@heliumui/react`, `@heliumui/angular`, `@heliumui/vue`. The tag prefix stays `ui-`.
