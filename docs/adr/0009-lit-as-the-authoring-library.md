---
status: accepted
date: 2026-12-03
decision-makers: Engineering lead (TBD), platform engineering
consulted: Component engineers
informed: Adopting product teams
---

# ADR-009: Components are authored with Lit 3, not Stencil

## Context and Problem Statement

The PRD recommends Lit (option A) and TDD §2 builds everything on Lit 3, but TDD §29 kept the authoring library open until spike S1 compared Lit and Stencil on size, developer experience and adapter output (TDD §28). By the end of Phase 0 the build, manifest pipeline, adapters, tests and three reference components exist on Lit.

## Decision Drivers

* Size budgets: shared runtime ≤ 7 KB, simple component ≤ 1.5 KB, all P0 ≤ 45 KB (PRD NFR-PERF, TDD §25).
* Render speed: 1,000 buttons ≤ 30 ms target; heliumui must beat the libraries in the R-13 comparison.
* One source of truth: the Custom Elements Manifest drives adapters, types and docs (ADR-005).
* Per-component ESM entry points and the `development` condition (`FR-PKG-1..4`, TDD §5).
* Real-browser tests in three engines with Vitest and Storybook (TDD §21).

## Considered Options

* Lit 3 (TDD default)
* Stencil 4 (`dist-custom-elements`)

## Decision Outcome

Chosen option: "Lit 3", because in spike S1 it rendered 1,000 buttons 12–17% faster, costs about 25% less per component (1.43 vs 1.81 KB brotli for `ui-button`), and fits the existing pipeline, while Stencil would only save about 0.3 KB on a page with one component and would need a new build, manifest source, codegen and test setup. Details: [spike S1 report](../spikes/s1-lit-vs-stencil.md).

### Consequences

* Good, because nothing built in Phase 0 changes.
* Good, because `lit` stays the only runtime dependency (TDD §4).
* Bad, because Lit leaves component structure to us (no compiler-enforced conventions); the reference components, the `new-component` generator and the review checklist carry that instead.
* Neutral, because both libraries' React adapters sit on `@lit/react`; ours is the smaller.

### Confirmation

`pnpm size` (runtime and per-tier budgets), the Tachometer and R-13 comparisons in `quality-gates`, and the `check-deps` rule that `@heliumui/core` depends only on `lit`.

## Pros and Cons of the Options

### Lit 3

* Good, because 58–63 ms for 1,000 buttons in Chromium 158 (Stencil 66–76 ms).
* Good, because `ui-button` alone is 1,430 B brotli, inside the 1.5 KB simple budget.
* Good, because the CEM analyzer, Vite library build, Vitest Browser Mode and Storybook support it directly.
* Bad, because Lit plus the core modules a button needs (about 6.1 KB) is more than Stencil's shared runtime (about 5.5 KB).

### Stencil 4

* Good, because a single-component page is about 290 B smaller.
* Good, because official React, Angular and Vue output targets exist.
* Bad, because `ui-button` alone is 1,806 B brotli, over the simple budget.
* Bad, because its own compiler replaces Vite, emits `docs-json` instead of a Custom Elements Manifest, and needs its own test runners or plugins.
* Bad, because decorators and JSX are required; its JSX types rejected `hidden` on `<slot>`; its React output target forbids `externalRuntime`.

## More Information

Closes the "Authoring library" item in TDD §29. TDD §2 already names Lit 3, so no other TDD change. Revisit only if Lit stops being maintained or a future Lit major breaks the size budgets.
