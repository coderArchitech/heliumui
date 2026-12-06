---
status: accepted
date: 2026-12-04
decision-makers: maintainers
consulted: core team
informed: contributors
---

# RFCs are Markdown files in `docs/rfcs/`, approved by merging their pull request

## Context and Problem Statement

The TDD (§27) asked for component RFCs as GitHub Discussions in an `rfc` category, and the PRD's Definition of Done
requires an approved RFC or API proposal for every component. The category was never created, the reviewer teams in
`CODEOWNERS` are placeholders, and Discussions cannot be created or linked from the automation that builds most
components. Phase 1 components could not meet the Definition of Done without a working process.

## Decision Drivers

* The approved API must be versioned next to the code it describes, and change with it.
* Approval must be a recorded, reviewable act that branch protection and `CODEOWNERS` can enforce.
* It must work for human contributors and for automated agents alike.

## Considered Options

* RFC files in `docs/rfcs/`, approved by merging the PR that adds them.
* GitHub Discussions in an `rfc` category (the original TDD plan).
* No RFC: treat the TDD's component sections as the approved API.

## Decision Outcome

Chosen option: RFC files in `docs/rfcs/`, approved through their pull request, because it is the only option that keeps
the API proposal versioned with the code, is enforceable through `CODEOWNERS` and branch protection, and works without
repository settings that do not exist yet.

### Consequences

* Good, because the RFC, the implementation and the API diff are reviewed together and stay in sync.
* Good, because rejected and superseded RFCs remain in history.
* Bad, because discussion before any code needs its own RFC-only PR instead of a lighter Discussion thread.

### Confirmation

The PR template links the RFC file; reviewers check "API matches the approved RFC" against it and the API diff report.

## More Information

Replaces `.github/DISCUSSION_TEMPLATE/rfc.yml`. TDD §27 and the PRD Definition of Done were updated in the same PR.
