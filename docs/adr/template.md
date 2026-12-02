---
# Copy this file to docs/adr/NNNN-kebab-case-title.md (next free number) and fill it in.
# status: proposed | rejected | accepted | deprecated | superseded by [ADR-NNNN](NNNN-title.md)
status: proposed
date: YYYY-MM-DD
decision-makers: list everyone involved in the decision
consulted: list everyone whose opinions are sought (two-way communication)
informed: list everyone kept up to date on progress (one-way communication)
---

# Short title of the solved problem and the chosen solution

## Context and Problem Statement

Describe the context and the problem in two or three sentences, or as a question. Link the PRD requirement IDs
(for example `FR-FW-2`, `NFR-A11Y-5`) and TDD sections (§N) the decision touches.

## Decision Drivers

* driver 1, for example a force or a requirement (cite the requirement ID)
* driver 2
* …

## Considered Options

* option 1
* option 2
* …

## Decision Outcome

Chosen option: "option N", because it is the only one that meets driver X, or it resolves force Y, or comes out best (see below).

### Consequences

* Good, because …
* Bad, because …

### Confirmation

How compliance is checked: a lint rule, a CI job, a test suite, a review checklist item or a spike result.

## Pros and Cons of the Options

### Option 1

* Good, because …
* Neutral, because …
* Bad, because …

### Option 2

* Good, because …
* Bad, because …

## More Information

Links to spikes, RFCs, related ADRs, and the conditions under which this decision should be revisited.
If this ADR changes the TDD, say which section and update it in the same pull request (TDD §27).
