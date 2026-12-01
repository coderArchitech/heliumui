---
status: accepted
date: 2026-11-28
decision-makers: Engineering lead (TBD), platform engineering
consulted: Micro-frontend shell owners
informed: Adopting product teams
---

# ADR-004: Importing `@heliumui/ui/<name>` defines `<ui-name>`; a class-only entry supports custom prefixes and scoped registries

## Context and Problem Statement

Custom elements are registered in a global, first-come registry: one tag name, one constructor. Most apps want `import '@heliumui/ui/button'` to just work. Micro-frontends built by different teams may load two versions of the library on one page, and a second `customElements.define('ui-button', …)` throws. How are components registered, and how do two versions coexist?

## Decision Drivers

* "Pay only for what you use": one entry point per component, no global side effects except an explicit `define` (PRD principle 3, `FR-PKG-2`, `FR-PKG-4`).
* Two library versions must coexist in micro-frontends (PRD problem statement, risk "Two library versions collide").
* Scoped custom element registries ship in Chrome/Edge 146 and Safari 26, not yet in Firefox (PRD "Newer platform features").
* Tree-shaking: class modules must have no side effects.
* Defining twice must never throw in production.

## Considered Options

* Two entries per component: a defining entry (`@heliumui/ui/button`) and a class-only entry (`@heliumui/ui/button/class`), with a version-guarded `define()`
* Class-only exports; consumers always call `define` themselves
* Auto-define everything from one package entry

## Decision Outcome

Chosen option: "Two entries per component with a version-guarded `define()`", because the common case stays a one-line import, the class entry enables custom prefixes and scoped registries, and `sideEffects` can list only the defining entries.

Rules (TDD §5, §13):

* `src/<name>/<name>.ts` exports `Ui<Name>` with no side effects; `src/<name>/define.ts` calls `define('ui-<name>', Ui<Name>)` and augments `HTMLElementTagNameMap`.
* Exports map: `"./button"` → `dist/button/define.js`; `"./button/class"` → `dist/button/button.js` (`FR-PKG-3`). The map is generated, so a component cannot ship without both entries.
* `define()` (core) returns silently if the tag exists; in dev builds it warns once when a different constructor or version already owns the tag.
* Each `define.ts` records its version in a global `Set` (`Symbol.for('heliumui.ui.versions')`, adapted from the TDD's `acme.ui.versions` placeholder) for support diagnostics.
* Three modes: default import; custom prefix (`defineWithPrefix('acme', { button: UiButton, … })` (a record of tag suffix → class; implemented in P0-27) subclasses because one constructor can be defined once per registry); scoped registry via `attachShadow({ customElementRegistry })`.
* Component templates never render other custom elements (TDD §13, PRD delta D4). Composites find children by `instanceof` or role, never by tag name. This is what makes prefixes and scoped registries safe.

### Consequences

* Good, because most consumers write one import per component and get typed tag names.
* Good, because a second copy of the library never crashes the page; dev builds tell the developer how to fix it.
* Good, because custom prefixes work in every browser today, and scoped registries work where supported.
* Bad, because the "no nested custom elements" rule means shared visuals (spinner, chevron, close icon) are core template functions rather than `<ui-icon>`, and composition must be done by consumers in light DOM.
* Bad, because with a custom prefix, consumer CSS and docs examples must use the new tag names.
* Neutral, because the CDN autoloader only handles the default `ui-` prefix (TDD §5).

### Confirmation

* Review checklist: no `<ui-*>` inside `html```; `define.ts` augments `HTMLElementTagNameMap`; class file has no side effects.
* Node import test loads every class entry without defining anything; publint and Are The Types Wrong validate the exports map (TDD §21, §23).
* Spike S3 verifies scoped-registry behaviour with Lit in Chrome 146 and Safari 26, including form association and the Popover API.

## Pros and Cons of the Options

### Defining entry + class-only entry

* Good, because it serves both the simple and the micro-frontend case.
* Neutral, because it doubles the number of exports entries (generated, so no maintenance cost).
* Bad, because consumers must understand which entry to use in the rare coexistence case (documented in "Micro-frontends and versioning").

### Class-only; consumers always define

* Good, because there are no side effects anywhere.
* Bad, because every consumer writes registration boilerplate, and the plain-HTML/CDN path gets harder (`FR-FW-1`).

### Auto-define everything from one entry

* Good, because it is simplest to explain.
* Bad, because it defeats tree-shaking and per-component budgets (PRD principle 3, size budgets).
* Bad, because it leaves no way to rename tags for version coexistence.

## More Information

* PRD: ADR-004, principle 3, `FR-PKG-2`, `FR-PKG-3`, `FR-PKG-4`, risk "Two library versions collide in micro-frontends".
* TDD: §5 (source layout, exports map, autoloader), §13 (define guard, three modes, scoped registry example, version registry), §29 delta D4 and risk "Scoped registries behave differently with Lit template cloning", §28 spike S3.
* Until Firefox ships scoped registries, docs recommend custom prefixes for cross-browser micro-frontends. Spike S3 validates this decision rather than reopening it; a failing result is recorded as a new ADR.
