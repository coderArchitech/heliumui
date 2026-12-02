---
status: accepted
date: 2026-11-28
decision-makers: Engineering lead (TBD), platform engineering
consulted: Design, Accessibility, Security
informed: Adopting product teams
---

# ADR-006: Tokens compile to CSS custom properties; component styles are static constructable stylesheets; no runtime CSS-in-JS

## Context and Problem Statement

Components must support light, dark and high-contrast themes, three densities, per-tenant brands switched at runtime, RTL, forced colours and strict CSP, while staying inside tight size and render budgets. Styling approaches range from static CSS to runtime CSS-in-JS that generates styles per instance. How are visual decisions expressed and delivered to components?

## Decision Drivers

* Theming without forking: theme, density and brand switched by attribute, scoped to a subtree, without reload (`FR-THEME-1`, `FR-THEME-2`, `FR-THEME-4`).
* White-label brands from 10 or fewer inputs (`FR-THEME-3`).
* Contrast verified in CI for every theme (`FR-THEME-5`).
* Consumer CSS wins without specificity fights (`FR-THEME-6`, cascade layers).
* Performance: one shared `CSSStyleSheet` per component class (PRD "Engineering rules"); render 1,000 buttons in ≤ 30 ms.
* Strict CSP and Trusted Types: no inline `<style>` injection that needs `unsafe-inline` (`NFR-SEC-2`, TDD §26).
* RTL through logical properties (`FR-I18N-4`); forced colours (`NFR-A11Y-7`); reduced motion (`NFR-A11Y-6`).

## Considered Options

* DTCG tokens → Style Dictionary → CSS custom properties; component styles as static `css` templates adopted as one constructable stylesheet per class
* Runtime CSS-in-JS (styles computed per instance or per prop combination in JavaScript)
* Utility-class CSS (for example Tailwind) inside shadow roots

## Decision Outcome

Chosen option: "Tokens as CSS custom properties + static constructable stylesheets", because custom properties inherit through shadow boundaries (so an attribute on any ancestor re-themes everything below it), static styles are parsed once per class, and constructable stylesheets satisfy strict CSP.

Rules (TDD §6, §9):

* Tokens are DTCG JSON in `packages/tokens/src` (primitive, semantic, density, component tiers), compiled by Style Dictionary into `@layer ui.tokens`, scoped by `data-ui-theme` and `data-ui-density` (runtime brands add `data-ui-brand`). Outputs ship as `@heliumui/tokens/light.css`, `dark.css`, `high-contrast.css`, `all.css` (`FR-PKG-7`).
* Component styles are `css` tagged templates in `<name>.styles.ts`, static, driven only by tokens, reflected attributes and `:state()`.
* Fallback chain: component hook, then semantic token (`var(--ui-button-primary-bg, var(--ui-color-action-primary-bg))`). No literal colour fallbacks; theme CSS is required (TDD delta D5), with a dev-only warning when it is missing.
* Only `var(--ui-*)` and system colours; only logical properties; a `forced-colors: active` block; focus ring via `focusRing()` on `:focus-visible`; durations from tokens (0 ms under reduced motion); `!important` only in `:host([hidden])`.
* Runtime brand themes use `createBrandTheme()` + `adoptTheme()` from `@heliumui/tokens/brand`, which adopts a constructed stylesheet into `document.adoptedStyleSheets`, never a `<style>` tag.
* Prefer reflected attributes + CSS over `classMap`/`styleMap` for state styling (TDD §25).

### Consequences

* Good, because theme switching is a single attribute change with no JavaScript re-render.
* Good, because styles cost one parse per class and nothing per instance.
* Good, because tokens feed CSS, TypeScript, Figma variables, Tailwind `@theme` and docs from one source (TDD §6).
* Good, because strict CSP and Trusted Types work without `unsafe-inline`.
* Bad, because theme CSS is mandatory: a page without it renders unstyled components (mitigated by the dev warning and docs).
* Bad, because dynamic per-instance styling must go through custom properties set by the consumer, not computed styles.
* Neutral, because Declarative Shadow DOM serialises adopted styles as `<style>` in SSR output (TDD §18), which is server-rendered markup, not runtime injection.

### Confirmation

* Stylelint with `postcss-lit`, `stylelint-use-logical` and `declaration-strict-value` rejects hex/`rgb()`/named colours and physical properties (TDD §9).
* `tools/check-contrast.ts` fails CI on any pair below 4.5:1 (text) or 3:1 (UI) in any theme (`FR-THEME-5`).
* Forced-colours visual baselines and a strict-CSP playground page in the e2e suite (TDD §12, §26).
* size-limit budget for token CSS: ≤ 6 KB per theme (TDD §25).

## Pros and Cons of the Options

### Tokens as custom properties + static constructable stylesheets

* Good, because it uses inheritance across shadow roots, which is exactly how theming needs to work.
* Good, because it is CSP-safe and has no runtime style cost.
* Bad, because every themeable value must be anticipated as a token or hook in advance.

### Runtime CSS-in-JS

* Good, because styles can depend on arbitrary JavaScript values.
* Bad, because it adds runtime and per-instance cost, which the PRD lists as a core problem with heavy kits ("Heavy UI kits").
* Bad, because it typically injects `<style>` tags, which conflicts with strict CSP.

### Utility classes inside shadow roots

* Good, because it is familiar to Tailwind users.
* Bad, because the utility CSS would have to be adopted into every shadow root, and it does not give consumers a stable theming API. Tailwind interop is handled by exporting tokens as a Tailwind v4 `@theme` file instead (`FR-THEME-8`).

## More Information

* PRD: ADR-006, "Design tokens, theming and white-labelling" (`FR-THEME-1`…`FR-THEME-10`), `FR-I18N-4`, `NFR-A11Y-6`, `NFR-A11Y-7`, `NFR-SEC-2`, "Engineering rules".
* TDD: §2 (Styles, Tokens), §6 (pipeline, `<ui-theme>`, brand themes, contrast check), §9 (conventions, focus ring, global CSS), §25 (runtime techniques), §26 (CSP), §29 delta D5.
* Related: ADR-001 (Shadow DOM and the customisation hooks).
