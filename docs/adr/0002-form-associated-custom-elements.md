---
status: accepted
date: 2026-11-28
decision-makers: Engineering lead (TBD), platform engineering
consulted: Accessibility, framework adapter owners
informed: Adopting product teams
---

# ADR-002: Every input is a form-associated custom element (`ElementInternals`)

## Context and Problem Statement

A `<ui-input>` inside a `<form>` must behave like a native input: its value appears in `FormData`, `form.reset()` restores it, constraint validation blocks submission, and autofill and back/forward restore work. The native control lives in the component's shadow root (ADR-001), so the outer form cannot see it. How do form controls take part in native forms?

## Decision Drivers

* Native form behaviour without framework glue (PRD Component API standard, "Forms").
* Plain HTML with no build step must work (`FR-FW-1`); server-template and HTMX users post real forms.
* Angular Reactive Forms, `ngModel`, Vue `v-model` and React controlled inputs must bind cleanly (PRD "Framework and platform support", TDD §15).
* Role and states set without consumer ARIA (`NFR-A11Y-4`).
* Validation errors visible only after interaction, rendered inline and announced (TDD §10).
* No polyfills (ADR-007); `ElementInternals` is Baseline (PRD "Newer platform features").

## Considered Options

* Form-associated custom elements via `ElementInternals`, implemented once in a `FormAssociated` mixin in `@heliumui/core`
* Hidden native `<input>` mirrored into the light DOM
* No native form participation; values exposed only through events and framework adapters

## Decision Outcome

Chosen option: "Form-associated custom elements via a `FormAssociated` mixin", because it is the only option that gives native `FormData`, reset, restore, disabled-fieldset and constraint validation from one implementation that every framework sees as a normal form control.

Rules (TDD §10):

* Every input extends `FormAssociated(UiElement)` (`static formAssociated = true`, `attachInternals()`).
* The `value` property is the live value; the `value` attribute maps to `defaultValue`, as on native inputs. `formResetCallback` restores `defaultValue`.
* Validity mirrors the inner native control (`validationTarget`) plus `setCustomValidity()`.
* The `invalid` event is cancelled; errors render in `part="error"` inside an `aria-live="polite"` region, and only after blur or a submit attempt (`:state(user-invalid)` plus `data-user-invalid`).
* Setting `value` from code fires no `input` or `change` event.
* Form values per component follow the TDD §10 "Form value by component" table (strings, `null` for unchecked, `FormData` for multi-value controls).
* `@model <prop> <event>` in JSDoc names the two-way binding pair that the Angular and Vue generators use (ADR-005).

### Consequences

* Good, because forms, `FormData`, `form.reset()`, `<fieldset disabled>`, autofill and bfcache restore work in plain HTML.
* Good, because adapters only map `@model` pairs; there is no per-framework form logic beyond the generated `ControlValueAccessor`s (`FR-FW-2` exception for forms bindings).
* Good, because `:user-invalid`-style styling and validation messages come from the browser, localised for free.
* Bad, because a custom element cannot be a form's submitter: `ui-button` submits through a temporary native button (TDD §8), so `event.submitter` is that proxy.
* Bad, because the mixin adds a fixed cost to every input, which counts against the 7 KB shared runtime (`NFR-PERF`, TDD §7).
* Neutral, because inline errors replace native validation bubbles, which is a deliberate UX choice.

### Confirmation

* Form tests per input: `FormData`, reset, restore, disabled, required/validation, "no event on programmatic change" (TDD §21, unit-tests skill).
* Playwright cross-framework suite covers `ngModel`, Reactive Forms, `v-model` and React controlled inputs (PRD "Testing strategy", TDD §21).
* Definition of Done item "Form-associated with validation and reset (input components)".

## Pros and Cons of the Options

### Form-associated custom elements (`ElementInternals`)

* Good, because it is the platform mechanism for exactly this problem, Baseline in all supported browsers.
* Good, because `internals.role` and `internals.states` also solve ARIA and custom-state styling.
* Bad, because some behaviour (submitter identity, implicit submission on Enter) needs small manual workarounds.

### Hidden native input in the light DOM

* Good, because it works in very old browsers.
* Bad, because it pollutes the consumer's DOM, breaks with framework reconciliation (React/Vue would remove or duplicate it), and validation still has to be mirrored by hand.
* Bad, because it is not needed under the browser policy (`NFR-COMPAT-1`).

### Events and adapters only

* Good, because there is no form-specific runtime code in components.
* Bad, because plain-HTML forms and server templates would not submit values, violating `FR-FW-1`.
* Bad, because each adapter would reimplement validation and reset, violating PRD principle 5 (one source of truth).

## More Information

* PRD: ADR-002, Component API standard ("Forms", "Event timing", "Controlled and uncontrolled"), `NFR-A11Y-4`, Definition of Done.
* TDD: §7 (`FormAssociated` in core), §8 (`ui-input`, `ui-button` submit proxy), §10 (mixin, behaviour, form values), §15 (adapters).
* Related: ADR-001 (why the native control is hidden in a shadow root), ADR-005 (`@model`).
