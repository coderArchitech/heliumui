---
status: accepted
date: 2026-12-02
decision-makers: Engineering lead (TBD), data grid stream
consulted: Platform engineering
informed: Adopting product teams
---

# ADR-008: The data grid model uses the in-house engine, not `@tanstack/table-core`

## Context and Problem Statement

`<ui-data-grid>` is split into a framework-free state model, a row pipeline, a virtualiser and a Lit renderer (TDD §19). The pipeline delegates filtering, sorting and column layout to a `GridEngine`, so the engine could be the minimal in-house one or an adapter over `@tanstack/table-core`. TDD §29 lists this as an open decision with the in-house engine as the default, to be settled by spike S6 (TDD §28).

## Decision Drivers

* `ui-data-grid` core budget: 20 KB, covering sort and selection; other features load lazily (TDD §19, §25).
* 100,000 client rows and 2 million server rows must stay smooth (`grid-100k-scroll` benchmark, TDD §25).
* `lit` is the only runtime dependency (TDD §4).
* Server mode: serialisable sort/filter models, abortable `getRows`, `{ mode: 'all', except }` selection (TDD §19).
* One behaviour contract for any engine (`describeGridEngine`).

## Considered Options

* In-house engine (`filter.ts`, `sort.ts`, `columns.ts`)
* Adapter over `@tanstack/table-core` 8.x

## Decision Outcome

Chosen option: "In-house engine", because it passes the shared contract, costs 1.3 KB gzip against 15.2 KB for the TanStack adapter, is 4–7× faster per pipeline stage on 100,000 rows, and adds no runtime dependency. Details and numbers: [spike S6 report](../spikes/s6-data-grid-model.md).

### Consequences

* Good, because the grid core keeps most of its 20 KB budget for the renderer, virtualiser and keyboard support.
* Good, because the model stays a small, Node-tested module we control, including empty-values-last and identity-preserving memo stages.
* Bad, because tree data, grouping and aggregation (P2) must be built in-house as lazily loaded feature modules.
* Neutral, because `GridEngine` stays an internal seam: a different engine can be tried later behind the same contract.

### Confirmation

`engine.contract.test.ts` runs in the `node` Vitest project in CI. The `ui-data-grid core (incremental)` size-limit entry (20 KB) guards the budget once P2-02 adds the element.

## Pros and Cons of the Options

### In-house engine

* Good, because 1.3 KB gzip (4.5 KB for the whole model with state, selection and pipeline).
* Good, because filter 100k rows in 15 ms and sort 50k rows by two columns in 38 ms in the spike; no per-row objects.
* Good, because the filter and sort models are plain data that server data sources receive unchanged.
* Bad, because every future feature (grouping, tree data) is ours to write and maintain.

### Adapter over `@tanstack/table-core` 8.x

* Good, because grouping, expanding and aggregation exist already.
* Bad, because 15.2 KB gzip: v8 registers every feature and does not tree-shake.
* Bad, because building the core row model for 100k rows took about 0.8 s and over 600 MB of heap in the spike.
* Bad, because `sortUndefined: 'last'` does not cover `null`/`NaN` and breaks multi-sort ties when both values are `undefined`; pinned columns ignore `columnOrder`. Both needed adapter workarounds.
* Bad, because it would be a second runtime dependency.

## More Information

Revisit when P2 tree data/grouping needs more than about 4 KB gzip in-house, or when `@tanstack/table-core` v9's tree-shakable build offers a sort/filter-only engine under about 4 KB gzip. Closes the "Data grid engine" item in TDD §29; TDD §19 is unchanged because it already names the in-house engine as the default.
