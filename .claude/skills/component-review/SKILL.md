---
name: component-review
description: Review a ui-* component change (PR, branch, diff or files) against the library's PR review checklist, Component API standard and Definition of Done — API shape, no nested custom elements, tokens/logical CSS, forced colours, keyboard map, forms, accessibility, size budget, stories, tests, adapters and changeset. Use when asked to review a component, PR or diff in this repo, or before handing back component work.
---

# Component review

Checks a change against the rules in:

- `wiki/TDD Lightweight Framework-Agnostic Component Library.md` — §27 review checklist, §8–§12, §21, §22, §25
- `wiki/PRD Lightweight Framework-Agnostic Component Library.md` — "Component API standard", "Definition of Done"

## 1. Gather the change

- PR number → `gh pr diff <n>` and `gh pr view <n>`.
- Branch → `git diff main...HEAD`.
- Nothing given → `git diff` + `git diff --staged` + untracked files.

Read every changed file in full, plus the component's sibling files (`<name>.ts`, `.styles.ts`, `define.ts`, `.test.ts`, `.stories.ts`, MDX page) even if unchanged — most findings are about what's missing. If there's an RFC/issue for the component, read it.

## 2. Run the automated checks that exist

Run whichever of these exist and record pass/fail with the relevant output: `pnpm lint`, `pnpm typecheck` (or `turbo run typecheck`), `pnpm codegen` then `git status` (stale generated files = finding), `pnpm vitest --project=browser --browser=chromium <path>`, `pnpm size`. Don't report a check as passing if you didn't run it.

## 3. Checklist

Go through every item. For each finding, cite `file:line`, state the rule, and give the fix.

**API (PRD API standard)**
- [ ] Matches the approved RFC; public API diff is intentional.
- [ ] Naming: `ui-<name>`, `Ui<Name>`, standard file names.
- [ ] Primitive props reflect; arrays/objects are `attribute: false`. Shared prop names used with shared meanings (`size` is `sm|md|lg`, etc.).
- [ ] Events: form controls use native `input`/`change` (`change` re-dispatched from host); others `ui-`-prefixed via `emit()`, bubbling + composed, typed `detail`, cancelable when there's a default action.
- [ ] **No event fires from a programmatic property change.**
- [ ] Slots and parts only from the fixed vocabularies; empty named-slot wrappers not rendered.
- [ ] JSDoc complete: `@tag`, `@status`, `@size`, `@slot`, `@csspart`, `@cssprop`, `@fires`/`@event`, `@model` for form controls. Undocumented public API = finding (manifest, adapters and docs all depend on it).
- [ ] `define.ts` augments `HTMLElementTagNameMap`; class file has no side effects.

**Architecture**
- [ ] **No nested custom elements in templates** (no `<ui-*>` inside `html```). Internal glyphs come from `@acme/ui-core/icons`.
- [ ] No new runtime dependency (only `lit`). `@acme/ui-core` imports only `lit`.
- [ ] Shared behaviour uses core controllers/mixins instead of being re-implemented.
- [ ] No `window`/`document` at import time (SSR).
- [ ] Global listeners only while open/active, removed on disconnect.
- [ ] Derived state in `willUpdate`; no layout reads in `render`/`willUpdate`; heavy controllers created lazily.

**Styles (TDD §9)**
- [ ] Tokens only — no hex, `rgb()`, named colours, or literal colour fallbacks.
- [ ] Logical properties only.
- [ ] Public hooks `--ui-<name>-*` documented; private vars use `--_`.
- [ ] `focusRing()` on `:focus-visible`; `forced-colors: active` block present.
- [ ] Targets ≥ 24×24 px; motion from tokens; animate only `transform`/`opacity`.
- [ ] No `!important` outside `:host([hidden])`; no `classMap`/`styleMap` for state styling where a reflected attribute or `:state()` works.

**Accessibility (TDD §12)**
- [ ] Semantics placed per component type (native control / light-DOM composite / data-driven composite / overlay). No ID reference crosses a shadow boundary.
- [ ] `label` attribute + `label` slot; icon-only controls warn without `label`.
- [ ] Keyboard map exported as data, drives the implementation, matches the APG pattern, RTL-aware.
- [ ] Focus management: `delegatesFocus` for single controls; overlays restore focus on close.
- [ ] Live updates via `announce()` or an `aria-live` error part, not ad hoc regions.

**Forms (TDD §10, input components)**
- [ ] Extends `FormAssociated`; `validationTarget` set; `setUserValue()` in input handlers; `markTouched` on blur.
- [ ] Errors only after interaction (`:state(user-invalid)`), rendered in `part="error"` with `aria-live="polite"`.
- [ ] `formValue()` matches the "Form value by component" table; reset and restore work.

**Overlays (TDD §11)**
- [ ] Popover API / `<dialog>`; no portals, no z-index; anchor + panel in one shadow root.
- [ ] `OverlayController` / `PresenceController` used; `ui-close` cancelable where appropriate.

**Tests, stories, docs, release**
- [ ] Browser tests cover rendering, props, events (including "no event on programmatic change"), forms, keyboard map (`testKeyboardMap`), RTL; role-based locators; ≥ 90% lines / 85% branches.
- [ ] Stories cover every variant and state; `play` functions for interactions; no story disables a11y checks without a written reason.
- [ ] MDX docs page exists with all required sections.
- [ ] Size-limit entry present and within tier.
- [ ] `pnpm codegen` leaves no diff; playground scenario added if forms/overlay behaviour changed.
- [ ] Changeset present and written for consumers (empty changeset for docs/test-only).
- [ ] Commit/PR title follows Conventional Commits (`feat(select): ...`).

## 4. Report

Order findings by severity:

1. **Blocking** — bugs, a11y failures, API-standard violations, nested custom elements, new deps, events on programmatic changes, missing form behaviour.
2. **Should fix** — missing tests/stories/docs/JSDoc, size or performance risks, style-rule violations.
3. **Nits.**

Then list the checks you ran with their result, and the checklist items you couldn't verify (for example, the manual screen-reader pass, design sign-off). Keep praise out; if a section is clean, say "no findings" in one line.
