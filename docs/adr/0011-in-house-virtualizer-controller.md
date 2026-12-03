---
status: accepted
date: 2026-12-03
decision-makers: Engineering lead (TBD), data grid stream
consulted: Platform engineering
informed: Component engineers
---

# ADR-011: Long lists use an in-house `VirtualizerController`, not `@lit-labs/virtualizer`

## Context and Problem Statement

Select (10,000 options), combobox, list and the data grid window long lists (TDD §19, §20: any list over 100 items is virtualised). TDD §29 leaves open whether that is an in-house reactive controller (default) or `@lit-labs/virtualizer`. P0-04 closes the open decisions at the end of Phase 0.

## Decision Drivers

* `lit` is the only runtime dependency of `@heliumui/core` and `@heliumui/ui` (TDD §4, enforced by `check-deps`).
* Shared controllers have a 1.5 kB budget each (ADR-013); the grid core has 20 kB (PRD NFR-PERF).
* Grid needs: fixed row height per density, non-keyed row recycling, scaled scrolling past browser height limits, column virtualisation, sticky pinned columns (TDD §19); none of them is a generic list layout.
* `select-open-10k` ≤ 50 ms and `grid-100k-scroll` ≥ 58 fps (TDD §25).

## Considered Options

* In-house `VirtualizerController` in `@heliumui/core` (TDD default)
* `@lit-labs/virtualizer` 2.1.1 (`virtualize` directive or `<lit-virtualizer>`)

## Decision Outcome

Chosen option: "In-house `VirtualizerController`", because `@lit-labs/virtualizer` would be a second runtime dependency (with `tslib`), costs about 7.5 KB brotli with Lit external (`virtualize` directive, esbuild minified, measured 2026-12-03; `<lit-virtualizer>` 7.9 KB), five times the controller budget, and renders keyed child elements and generic flow/grid layouts that the grid's recycled rows, scaled scrolling and column windowing would have to work around. The in-house controller only computes a window (`floor(scrollTop / rowHeight)` with overscan, spacer size, scale factor) for templates that components already own.

### Consequences

* Good, because the budget and dependency rules hold, and the controller is shared by select, combobox, list and grid.
* Good, because the windowing math is pure and testable in Node, next to the grid model (ADR-008).
* Bad, because variable row heights (P2) and scroll anchoring are ours to build.
* Neutral, because `@lit-labs/virtualizer` remains a "labs" package (last release July 2025 at the time of writing); revisit if it becomes a stable, tree-shakable core under 1.5 kB.

### Confirmation

The controller gets a `@heliumui/core/virtualizer` entry and thus its own `shared controller` size-limit entry (1.5 kB, generated, ADR-013); `select-open-10k` and `grid-100k-scroll` benchmarks (TDD §25); `check-deps` keeps `lit` the only runtime dependency.

## More Information

Closes the "Virtualiser" item in TDD §29. Built in Phase 1 (weeks 9–10) per TDD §28's critical path.
