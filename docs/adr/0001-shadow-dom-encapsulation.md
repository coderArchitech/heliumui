---
status: accepted
date: 2026-11-28
decision-makers: Engineering lead (TBD), platform engineering
consulted: Design, Accessibility
informed: Adopting product teams
---

# ADR-001: Shadow DOM by default, styled through tokens, custom properties and `::part()`

## Context and Problem Statement

`@heliumui/ui` components are used inside React, Angular, Vue and plain-HTML apps, alongside the host app's own CSS (Tailwind, global resets, legacy stylesheets). Components need predictable rendering whatever CSS surrounds them, yet consumers must be able to brand and adjust them without forking. Where does a component's internal DOM live, and how is it styled from outside?

## Decision Drivers

* Style isolation: host CSS must not break component internals, and component CSS must not leak (PRD principle 6, "Styleable without forking").
* Native focus behaviour for single-control components (PRD Component API standard, "Focus").
* A small, stable, documented styling API that is part of semver (PRD "Versioning": parts and CSS custom properties are breaking-change surface).
* Accessibility relationships must resolve: IDs cannot cross shadow boundaries (`NFR-A11Y-5`, TDD §12).
* SSR through Declarative Shadow DOM (`FR-SSR-1`, TDD §18).
* Zero layout shift on upgrade (`NFR-PERF-1`).

## Considered Options

* Shadow DOM for every component, styled via tokens → `--ui-<component>-*` custom properties → `::part()`
* Light DOM for every component, styled with scoped class names
* Shadow DOM by default, light DOM per documented case where a component must join the host's layout or text flow

## Decision Outcome

Chosen option: "Shadow DOM by default, light DOM per documented case", because it gives isolation and native focus delegation for almost every component while leaving a reviewed escape hatch for the few elements whose content must participate in the surrounding layout or inline text flow.

Rules (TDD §2, §8, §9, §12):

* Every component attaches a shadow root. Single-control components set `delegatesFocus: true` in `shadowRootOptions` so `focus()` reaches the inner native control.
* Customisation hooks, in order of preference: design tokens, then `--ui-<component>-<property>` custom properties, then `::part()` from the fixed part vocabulary (`control`, `label`, `field`, `prefix`, `suffix`, `hint`, `error`, `panel`, `header`, `body`, `footer`, `icon`). Custom states are exposed with `:state()`.
* Private working variables use the `--_` prefix and are never documented.
* All ARIA relationships stay inside one tree, following the placement rule in TDD §12 (native control in shadow root; light-DOM composite items with `ElementInternals` roles; data-driven items in the shadow root; overlays with native `<dialog>`/`[popover]` in the shadow root).
* A light-DOM component is allowed only when it must join the host's layout or text flow. The reason is recorded in its RFC and on its docs page. No v1.0 component in the PRD inventory is currently planned this way; `ui-theme` uses a shadow root with `:host { display: contents; }` instead (TDD §6).

### Consequences

* Good, because host CSS cannot break internals and components look the same in every framework.
* Good, because the styling API (custom properties, parts, states) is explicit, appears in the manifest (ADR-005) and is covered by the API diff check (TDD §24).
* Good, because `delegatesFocus` gives native `focus()`/`blur()` behaviour and correct `:focus-visible` handling.
* Bad, because `<label for>` and `aria-labelledby` cannot point into a shadow root, so every labelled component must own its label (`label` attribute + `label` slot) until Reference Target ships (`NFR-A11Y-5`).
* Bad, because consumers cannot style arbitrary internals; requests for new hooks become API changes (PRD risk "Shadow DOM styling limits frustrate consumers").
* Bad, because the document-level autoloader cannot see tags rendered inside other apps' shadow roots (TDD §5).

### Confirmation

* Review checklist (TDD §27, `.github/pull_request_template.md`): semantics placed per TDD §12; no ID reference crosses a shadow boundary.
* Manifest completeness check fails on an undocumented `@csspart`, `@cssprop` or `@cssstate` (TDD §14).
* Unit tests query by role and accessible name, which proves names compute through Shadow DOM (TDD §12, §21).

## Pros and Cons of the Options

### Shadow DOM for every component

* Good, because isolation is uniform and there is one mental model.
* Bad, because a component that must flow inline with surrounding text, or contribute children directly to a parent grid/flex layout, cannot do so cleanly.

### Light DOM for every component

* Good, because `<label for>`, `aria-labelledby` and global CSS work unchanged.
* Bad, because host CSS can break any component, and there is no `<slot>` composition, so content projection must be hand-rolled and fights framework rendering.
* Bad, because no constructable stylesheet sharing per shadow root (ADR-006) and no Declarative Shadow DOM SSR.

### Shadow DOM by default, light DOM per documented case

* Good, because it keeps the benefits of Shadow DOM where they matter and allows a reviewed exception.
* Neutral, because each exception needs its own justification and docs note.
* Bad, because exceptions have a different styling model, which consumers must learn per case.

## More Information

* PRD: "Architecture decisions" (ADR-001), "Component API standard" (Styling API, Focus, ARIA), `NFR-A11Y-5`, `FR-SSR-1`.
* TDD: §2 (Encapsulation), §8 (reference components), §9 (styling conventions), §12 (placement rule), §18 (DSD output).
* Revisit when Reference Target ships in all engines: outer-to-inner ARIA references would then be possible.
* The open authoring-library decision (Lit vs Stencil, TDD §29, spike S1) does not affect this ADR; both use Shadow DOM.
