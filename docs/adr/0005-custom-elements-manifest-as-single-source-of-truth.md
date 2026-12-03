---
status: accepted
date: 2026-11-28
decision-makers: Engineering lead (TBD), platform engineering
consulted: Framework adapter owners, Docs
informed: Adopting product teams
---

# ADR-005: The Custom Elements Manifest is the single source of truth for every API surface outside the component classes

## Context and Problem Statement

Each component's public API (properties, attributes, events, slots, parts, CSS custom properties, states, two-way binding pairs) must reach React, Angular and Vue adapters, JSX/Vue/Svelte types, VS Code and JetBrains hints, Storybook API tables, global `:not(:defined)` CSS, size-limit entries and the semver check. Writing any of these by hand for 58 components guarantees drift. Where is the API described, and how do the other artefacts get it?

## Decision Drivers

* PRD principle 5, "One source of truth": components are written once.
* `FR-FW-2`: adapters are generated, never hand-written (forms bindings excepted).
* `FR-FW-6`: IDE autocomplete without adapters.
* `FR-PKG-5`: `custom-elements.json`, VS Code custom data and `web-types.json` ship in the package.
* PRD "Testing strategy", API surface row: a manifest diff decides the semver bump.
* Documentation coverage target: 100% of components with an API table (PRD success metrics).
* `FR-FW-4`: adapter overhead at most 0.3 KB per component (TDD delta D1 adds a shared ≤ 1.5 KB adapter runtime).

## Considered Options

* JSDoc + TypeScript in the component source → `@custom-elements-manifest/analyzer` → `custom-elements.json` → generators
* Hand-written adapters, types and docs per framework
* A separate API schema file per component (YAML/JSON) that generates both component boilerplate and adapters

## Decision Outcome

Chosen option: "JSDoc + TypeScript → analyzer → manifest → generators", because the API is described next to the code that implements it, the analyzer is the ecosystem standard, and every downstream artefact can be regenerated and checked in CI.

Rules (TDD §14):

* Required JSDoc: `@tag`, `@status`, `@since`, `@slot` (including default `-`), `@csspart`, `@cssprop`, `@cssstate`, `@event`/`@fires` with `detail` type, `@model <prop> <event>` for form controls, `@deprecated` when deprecated, `@size simple|medium|complex|grid` (TDD §25; `grid` is the data grid core's own tier), and a description on every public member.
* Custom tags are read by an in-house analyzer plugin, `heliumui-tags` (`acme-tags` in the TDD).
* Generators in `tools/codegen` read the manifest and write React wrappers, Angular proxies and value accessors, Vue wrappers and `GlobalComponents` types, Svelte types, global CSS, exports entries, size-limit entries, Storybook API data, a docs completeness report and the API diff.
* Generated files are committed under `generated/`; CI runs `pnpm codegen` and fails on `git diff`. Generated files are never edited by hand.

### Consequences

* Good, because adapters, types, IDE data and docs cannot drift from the component.
* Good, because the semver check is mechanical: removed or renamed surface needs a major changeset (TDD §24).
* Good, because adding a framework is a new generator, not 58 hand-written wrappers.
* Bad, because JSDoc becomes load-bearing: a missing tag silently drops an API from every artefact, so a completeness check is mandatory.
* Bad, because the team owns in-house Angular and Vue generators (about 200 lines each) and depends on third-party analyzer plugins whose exact options are confirmed in Phase 0.
* Neutral, because committed generated files make diffs larger but reviewable.

### Confirmation

* CI `verify` job: `pnpm turbo run build codegen …` then `git diff --exit-code` (TDD §23).
* Manifest completeness check fails on undocumented public members (TDD §14).
* `tools/api-diff.ts` compares against the last published manifest and enforces the minimum bump (TDD §24).
* Spike S2 generates React, Angular and Vue adapters for Button and Input and runs them in the playgrounds.

## Pros and Cons of the Options

### JSDoc → analyzer → manifest → generators

* Good, because it is the standard format read by Storybook, IDE plugins and tooling across the Web Components ecosystem.
* Good, because the manifest also ships to consumers and AI tooling (PRD "AI readiness").
* Bad, because analyzer limits (for example complex type aliases) need plugins such as `@wc-toolkit/type-parser`.

### Hand-written adapters and docs

* Good, because there is full control over each framework's idiom.
* Bad, because it multiplies maintenance by the number of frameworks and violates `FR-FW-2` and principle 5.

### Separate API schema file

* Good, because the schema is explicit and easy to validate.
* Bad, because the API is then described twice (schema and class), which is the drift this ADR exists to prevent.

## More Information

* PRD: ADR-005, principle 5, `FR-FW-2`, `FR-FW-4`, `FR-FW-5`, `FR-FW-6`, `FR-PKG-5`, Definition of Done ("JSDoc complete").
* TDD: §14 (JSDoc contract, analyzer config, generator table), §15 (adapters), §22 (Storybook API data), §24 (API diff), §25 (size tiers), §29 deltas D1, D2, D7.
* Open sub-decision (TDD §29): React wrapper generator, `@lit/react` + in-house generator (default) or `@wc-toolkit/react-wrappers`. Either choice consumes the manifest, so it does not change this ADR.
