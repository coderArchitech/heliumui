<!--
PR title must follow Conventional Commits, e.g. `feat(select): add option groups` (checked by commitlint).
Delete sections that do not apply. Leave a checkbox unticked and say why rather than ticking something you did not verify.
-->

## Summary

<!-- What changes for consumers, and why. One or two sentences. -->

Closes #
RFC: <!-- docs/rfcs/NNNN-ui-<name>.md, required for new components and breaking changes -->
Task ID (wiki tracker): <!-- e.g. P1-12 -->

## Type of change

- [ ] New component
- [ ] Component change (feature or fix)
- [ ] Core (`@heliumui/core`), tokens (`@heliumui/tokens`) or icons (`@heliumui/icons`)
- [ ] Adapters / codegen (`@heliumui/react`, `@heliumui/angular`, `@heliumui/vue`, `tools/`)
- [ ] Docs, tests, CI or tooling only (empty changeset)
- [ ] Breaking change (removes or renames a tag, property, attribute, event, slot, part, CSS custom property or state; changes a default; drops a browser or framework version)

## Review checklist (TDD §27)

- [ ] API matches the approved RFC; the API diff report is as expected
- [ ] No nested custom elements in templates; no new runtime dependency (`lit` only; `@heliumui/core` imports only `lit`)
- [ ] Tokens only, logical properties only, `forced-colors` checked
- [ ] Keyboard map exported, implemented and tested
- [ ] Size within tier (`@size`); benchmarks unchanged
- [ ] Stories cover every variant and state; `play` functions for interactions
- [ ] Adapters regenerated (`pnpm codegen` leaves no diff) and the playground scenario added
- [ ] Changeset written for consumers, not for maintainers

## Component API standard (PRD)

<!-- For component and core changes. -->

- [ ] Naming: tag `ui-<name>`, class `Ui<Name>`, files `<name>.ts`, `<name>.styles.ts`, `define.ts`, `<name>.test.ts`, `<name>.stories.ts`
- [ ] Primitive props reflect; arrays and objects are properties only; shared prop names (`size`, `variant`, `disabled`, `label`, …) keep their shared meaning
- [ ] Form controls fire native `input`/`change`; other events are `ui-` prefixed, bubbling, composed, typed `detail`, cancelable where there is a default action
- [ ] No event fires from a programmatic property change
- [ ] Slots and parts come from the fixed vocabularies; empty named-slot wrappers are not rendered
- [ ] JSDoc complete: `@tag`, `@status`, `@since`, `@size`, `@slot`, `@csspart`, `@cssprop`, `@cssstate`, `@fires`/`@event`, `@model` (form controls); every public member described
- [ ] `define.ts` augments `HTMLElementTagNameMap`; the class file has no side effects
- [ ] SSR-safe: no `window`/`document` at import time; global listeners only while open or active, removed on disconnect
- [ ] No layout reads in `render`/`willUpdate`; derived state in `willUpdate`
- [ ] Focus ring on `:focus-visible` via `focusRing()`; targets at least 24 × 24 px; motion from tokens; `!important` only in `:host([hidden])`

## Accessibility (TDD §12)

- [ ] Semantics placed per the component-type rule; no ID reference crosses a shadow boundary
- [ ] `label` attribute and `label` slot; icon-only controls warn without `label`
- [ ] Keyboard map matches the APG pattern and is RTL-aware
- [ ] Focus management verified (`delegatesFocus` for single controls; overlays restore focus)
- [ ] Live updates via `announce()` or the `aria-live` error part
- [ ] 0 axe violations in all stories and themes

## Forms and overlays

- [ ] Inputs: extend `FormAssociated`; `FormData`, `form.reset()`, restore and validation tested; errors only after interaction (`:state(user-invalid)`)
- [ ] Overlays: Popover API or `<dialog>`; no portals or z-index; anchor and panel in one shadow root; `OverlayController`/`PresenceController` used

## Definition of Done (new or promoted components)

<!-- Copy into the component's tracking issue as well. Unticked items must be listed under "Still open". -->

- [ ] RFC or API proposal approved: props, events, slots, parts, CSS custom properties
- [ ] Follows the Component API standard; JSDoc complete, so the manifest and API tables are complete
- [ ] Styles use tokens only; correct in light, dark and high contrast, and in all three densities
- [ ] Form-associated with validation and reset (input components)
- [ ] Keyboard support matches the APG pattern; focus management verified
- [ ] 0 axe violations in all stories; manual check with NVDA and VoiceOver at minimum
- [ ] RTL verified; all built-in strings translatable
- [ ] Unit and interaction tests at ≥ 90% line coverage (≥ 85% branches), passing in Chromium, Firefox and WebKit
- [ ] Visual baselines for every variant, state and theme
- [ ] Within its size budget, with a size-limit entry added
- [ ] SSR-safe import; SSR level documented
- [ ] Verified in the React, Angular and Vue playgrounds, including forms binding
- [ ] Storybook docs page complete, with HTML, React, Angular and Vue examples
- [ ] Changeset added
- [ ] Design sign-off (matches Figma) and accessibility sign-off

## Checks run locally

<!-- Paste the commands you ran and their results. Do not list checks you did not run. -->

```text
pnpm build
pnpm codegen && git status
pnpm lint
pnpm test
pnpm size
```

## Still open / deviations

<!-- Definition of Done items not yet met (e.g. manual screen-reader pass, design sign-off), and any deviation from the TDD with the reason. -->
