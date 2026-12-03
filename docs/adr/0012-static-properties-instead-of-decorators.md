---
status: accepted
date: 2026-12-03
decision-makers: Engineering lead (TBD), platform engineering
consulted: Component engineers
informed: Contributors
---

# ADR-012: Components declare reactive properties with `static properties`, not decorators

## Context and Problem Statement

TDD §2 and §8 write components with Lit decorators in TypeScript's `experimentalDecorators` mode (`@property`, `@query`), and TDD §29 leaves open whether to move to standard decorators with `accessor`. Building the reference components (P0-45) showed that any decorator use costs bytes the budgets cannot spare.

## Decision Drivers

* `ui-button` must fit the 1.5 kB simple budget; the base runtime must fit 7 kB (ADR-013).
* The Custom Elements Manifest must still see every property, attribute, type and description (ADR-005).
* `useDefineForClassFields: false` stays (class fields must not shadow Lit's accessors).

## Considered Options

* TypeScript experimental decorators (TDD default)
* Standard decorators with `accessor`
* No decorators: `static properties` plus JSDoc on plain class fields

## Decision Outcome

Chosen option: "No decorators", because with decorators the library build emits a decorator helper module and every component pulls in `lit/decorators.js`, which put `ui-button` over 1.5 kB and the runtime toward its limit (docs/contributing/reference-components.md). `static properties` is plain Lit, costs nothing extra, and the analyzer reads it (with `litelement: true`) together with the JSDoc on the class fields. Standard decorators were not chosen: they need `accessor` fields and a different `useDefineForClassFields` setup, and their emitted helpers cost more, not less.

Rules:

* Components and core declare reactive properties in `static properties` (`{ reflect: true, useDefault: true }` for reflected properties with defaults, since `perf(checkbox)`), and document each on the class field.
* Element references are fields set in `firstUpdated()` or `renderRoot.querySelector` getters, not `@query`.
* Tests and stories may use decorators.

### Consequences

* Good, because no decorator helper or `lit/decorators.js` in any bundle.
* Bad, because the property type and its options live in two places (field and `static properties`); the review checklist and the reference components keep them together.

### Confirmation

`pnpm size`; the reference components and the `new-component` skill use `static properties`; code review (component-review skill).

## More Information

Closes the "Decorators" item in TDD §29; TDD §2 and §8 updated to say so. The decision was taken in P0-45 and documented in docs/contributing/reference-components.md; this ADR records it.
