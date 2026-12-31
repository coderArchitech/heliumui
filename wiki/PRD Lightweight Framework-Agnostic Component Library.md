# PRD: Lightweight Framework-Agnostic Component Library

Nov 26, 2026 · @nitesh

## Document info

This PRD covers v1.0 of a lightweight component library for B2B web apps. It is built on web standards (Web Components), so one codebase works in React, Angular, Vue, Svelte and plain HTML.

| Field | Value |
| --- | --- |
| Status | Draft for review |
| PRD version | 0.1 |
| Working name | TBD (placeholder in this doc: `@acme/ui`) |
| Custom element prefix | TBD (placeholder: `ui-`, e.g. `<ui-button>`) |
| Product owner | TBD |
| Engineering lead | TBD |
| Design lead | TBD |
| Required reviewers | Platform engineering, Design, Accessibility, Security |
| Target v1.0 GA | About 24 weeks from kickoff (see Roadmap) |

**Requirement IDs.** Requirements are tagged (for example `FR-FW-1`, `NFR-PERF-3`) so tickets, tests and reviews can trace back to this document.

## Problem statement and vision

B2B companies often run React, Angular and Vue apps side by side, and each team rebuilds the same buttons, tables and forms. The result is inconsistent UX, duplicated work, uneven accessibility and heavy pages.

**Problems to solve**

- **Duplicated effort.** The same components are rebuilt in every framework silo and drift apart.
- **Heavy UI kits.** General-purpose kits bring runtime CSS-in-JS, large dependency trees and code for features a screen never uses. That slows data-dense dashboards.
- **Accessibility risk.** B2B buyers ask for VPAT/ACR reports, and laws such as the European Accessibility Act and Section 508 apply. Ad-hoc components rarely pass an audit.
- **White-label needs.** Multi-tenant products need per-customer branding, which most kits support poorly.
- **Micro-frontends.** Teams ship independently, so two versions of one library can collide on the same page.

**Vision.** One set of standards-based components, written once and usable in any web stack. It should be the smallest and fastest credible option for building B2B applications, and accessible, themeable and documented by default.

**Positioning.** For B2B product and platform teams who build data-heavy web apps across several frameworks, `@acme/ui` is a component library of native Web Components with a near-zero runtime cost. Unlike framework-locked kits, it gives React, Angular, Vue, Svelte and plain HTML one codebase, one design language and one test suite.

## Goals, non-goals and success metrics

v1.0 succeeds when a team on any major framework can build a full B2B screen with it, within the size and accessibility budgets below, enforced by CI.

**Goals**

1. **Lightest credible full B2B set.** Hard size and performance budgets per component, checked on every pull request.
2. **Framework-agnostic.** First-class support for React 18/19, Angular 17+, Vue 3, Svelte 5 and plain HTML from one codebase.
3. **Accessible by default.** WCAG 2.2 AA in every component, theme and density.
4. **Themeable and white-label.** Brand, dark mode and density through design tokens, with no forking.
5. **Production-grade quality.** Real-browser tests, Storybook docs, semantic versioning and automated releases.
6. **Fast adoption.** A new developer renders a first component less than 10 minutes after install.

**Non-goals for v1.0**

- A CSS utility framework. The library works alongside Tailwind or plain CSS but does not replace them.
- Charts and data visualisation. Integration guidance only.
- Rich-text editor, spreadsheet, Gantt chart, Kanban board.
- App concerns: routing, state management, data fetching.
- Legacy browsers (IE11, pre-Chromium Edge) and native mobile (React Native, Flutter).

**Success metrics** (initial targets; Phase 0 benchmarks set the baseline, and targets may tighten but never loosen without review)

| Metric | Target | How it is measured |
| --- | --- | --- |
| Base runtime (Lit + base core: element, forms, registration, slots, glyphs, styles) | ≤ 7 KB min+brotli; each further shared controller ≤ 1.5 KB; whole shared runtime ≤ 13 KB (ADR-013, amended in P2-13) | size-limit in CI |
| Simple component, incremental | ≤ 1.5 KB min+brotli | size-limit per entry point |
| Typical B2B page (about 15 components) | ≤ 40 KB JS + ≤ 12 KB CSS, brotli | Reference app build |
| Render 1,000 buttons | ≤ 30 ms median, mid-tier laptop | Tachometer benchmark |
| Data grid, 100,000 rows | 60 fps scroll, ≤ 100 ms first render | Benchmark app |
| Automated accessibility violations | 0 across all stories and themes | axe-core in CI |
| Keyboard support | 100% of interactive components | APG checklist per component |
| Test coverage | ≥ 90% lines, ≥ 85% branches | Vitest coverage gate |
| Documentation coverage | 100% of components with docs page, API table and HTML/React/Angular/Vue examples | CI check against the Custom Elements Manifest |
| Time to first component | < 10 minutes | Onboarding test with new developers |
| Adoption | ≥ 3 product teams on ≥ 2 frameworks in production within 6 months of v1.0 | Internal tracking |
| Bug response | P1 issues triaged within 2 business days | GitHub metrics |

## Users, personas and use cases

The primary customer is the app developer on any framework. The platform team that maintains the library is a close second, because maintenance cost decides whether the library survives.

| Persona | Who they are | What they need |
| --- | --- | --- |
| App developer | Builds product screens in React, Angular, Vue or plain HTML | Idiomatic API in their framework, full types, forms integration, copy-paste examples |
| Platform / design-system team | Owns and evolves the library | Automation, low maintenance cost, clear governance, safe releases |
| Product designer | Designs B2B flows | Figma kit that matches code, tokens, usage guidelines |
| Tenant admin / customer | Brands a white-labelled portal | Brand theming from a few inputs, no code changes |
| End user | Power user of admin consoles and dashboards | Keyboard speed, dense layouts, readable data, assistive-technology support |
| QA and accessibility specialist | Tests apps built on the library | Stable test hooks, documented keyboard maps, published ACR/VPAT |

**Primary use cases**

1. Admin consoles and back-office dashboards: tables, filters, forms, bulk actions.
2. Multi-step workflows: onboarding, quoting, approvals.
3. Settings and configuration pages with heavy form validation.
4. Micro-frontends from different teams and frameworks composed into one shell.
5. Embeddable widgets that B2B SaaS customers drop into their own sites with one script tag.
6. White-labelled customer portals, one brand per tenant.
7. Server-rendered pages (marketing, docs) that need a few interactive components.

## Product principles

When two requirements conflict, the earlier principle in this list wins.

1. **Accessible by default.** Accessibility is built in, never an option to switch on.
2. **Platform first.** Use native HTML, CSS and browser APIs (`<dialog>`, Popover API, `ElementInternals`, anchor positioning) before writing JavaScript.
3. **Pay only for what you use.** One entry point per component, no global side effects except an explicit `customElements.define`.
4. **Zero runtime dependencies beyond Lit.** Any new runtime dependency needs an RFC and a size review.
5. **One source of truth.** Components are written once. Framework adapters, types, IDE hints and API docs are generated from the Custom Elements Manifest.
6. **Styleable without forking.** Tokens, then CSS custom properties, then `::part()`. Never `!important` fights.
7. **Boring, stable APIs.** Consistent names across components, strict semver, deprecation before removal.
8. **Automate every check that can be automated.** Size, accessibility, types, visuals and API changes are checked by machines, not by memory.
9. **Measure, don't guess.** Every performance claim is backed by a benchmark that runs in CI.

## Architecture and technology decision

**Recommendation:** build the components as native Web Components (Custom Elements + Shadow DOM) written with Lit, and generate thin framework adapters from the Custom Elements Manifest. Lit itself is about 5 KB minified and compressed ([lit.dev](https://lit.dev/)), and that cost is shared by every component on the page.

&#91;embedded content: Package architecture · tokens and core → components → manifest → adapters and docs\]

Tokens and core feed the components. The manifest generated from the components drives every adapter and the docs, so no API is written twice.

**Options considered**

| Option | Runtime cost | Framework reach | Maintenance and ecosystem | Verdict |
| --- | --- | --- | --- | --- |
| A. Lit Web Components + generated adapters | \~5 KB shared runtime | All frameworks and plain HTML | Mature; OpenJS Foundation project; the most popular web-component library | **Recommended** |
| B. Stencil (compiler) | Small compiled runtime plus lazy loader | All; built-in React/Angular/Vue output targets | Good; ties the project to Stencil's own compiler and build | Strong alternative; compare in Phase 0 spike |
| C. Vanilla Custom Elements, no library | 0 KB | All | Hand-rolled reactivity, templating and SSR for 60+ components | Too costly to maintain |
| D. Headless core + one renderer per framework | Small core + a renderer per framework | All, but N implementations | Best per-framework feel; N times the styling, testing and docs | Too costly for one team |
| E. Framework-specific (e.g. React only) | Framework runtime | One framework | Simplest for single-stack companies | Fails the multi-framework goal |

**Why Lit**

- Output is standard custom elements, so components work anywhere HTML works and the exit cost is low.
- Small runtime and fast template updates without a virtual DOM.
- Neutral governance: Lit moved to the OpenJS Foundation in October 2025 ([OpenJS](https://openjsf.org/blog/lit-moves-to-openjs-foundation)).
- Useful first-party packages: `@lit/react`, `@lit/context`, `@lit/localize`, `@lit-labs/ssr`, `@lit-labs/virtualizer`.

**Architecture decisions (ADRs to record in the repo)**

| ADR | Decision |
| --- | --- |
| ADR-001 Encapsulation | Shadow DOM by default; styling through tokens, CSS custom properties and `::part()`. Light DOM only where a component must join the host's layout or text flow, documented per case. |
| ADR-002 Forms | Every input is a form-associated custom element (`ElementInternals`): native `FormData`, `form.reset()`, constraint validation, `:user-invalid`. |
| ADR-003 Overlays | Native `<dialog>` and Popover API (top layer, no portals). CSS anchor positioning for placement, with a small lazy-loaded JS fallback. |
| ADR-004 Registration | Importing `@acme/ui/button` defines `<ui-button>`. A separate class-only entry lets consumers register a custom prefix or use scoped registries for micro-frontends. |
| ADR-005 Single source of truth | `@custom-elements-manifest/analyzer` reads JSDoc and produces `custom-elements.json`. That file generates React and Angular wrappers, Vue and JSX types, VS Code and JetBrains hints, and Storybook API tables. |
| ADR-006 Styling | Tokens compile to CSS custom properties. Component styles are static constructable stylesheets shared by all instances. No runtime CSS-in-JS. |
| ADR-007 Output | ESM only, ES2022, no polyfills shipped. |

**Package layers**

1. `@acme/tokens`: design tokens (DTCG JSON) compiled to CSS variables, TypeScript and JSON.
2. `@acme/ui-core`: base class and shared controllers (focus, keyboard, roving tabindex, typeahead, forms, localisation, overlays).
3. `@acme/ui`: the web components.
4. `@acme/icons`: tree-shakable SVG icons, one file per icon.
5. `@acme/ui-react`, `@acme/ui-angular`, `@acme/ui-vue`: generated adapters.
6. Consumer apps, or plain HTML through the CDN build.

## Framework and platform support

Every component works in plain HTML with no build step. Official adapters add idiomatic types, events and forms binding for React, Angular and Vue.

| Platform | Versions | Integration | Must support |
| --- | --- | --- | --- |
| Plain HTML / CDN | Evergreen browsers | `<script type="module">` from a CDN; optional autoloader that defines components when they first appear | No build tools; server templates (Rails, Django, .NET, PHP), HTMX |
| React | 18 and 19 | React 19 handles custom-element properties and events natively. `@acme/ui-react` adds generated wrappers (via `@lit/react`) for React 18 and better DX | Typed props, `onX` event props, refs, controlled and uncontrolled inputs, JSX types |
| Next.js | Current major, App Router | Client components for interactivity; optional server rendering with Declarative Shadow DOM | No hydration warnings |
| Angular | 17+ (current and previous major tested) | `@acme/ui-angular`: generated standalone wrapper directives with typed inputs and outputs, so `CUSTOM_ELEMENTS_SCHEMA` is not needed | `ControlValueAccessor` for Reactive Forms and `ngModel`, signals, zoneless change detection, Angular SSR |
| Vue | 3.4+ | Native custom-element support; `@acme/ui-vue` adds `GlobalComponents` types and `v-model` bindings | `isCustomElement` config documented; Nuxt guidance |
| Svelte | 5 | Native custom-element support plus type definitions | Bindings and events |
| Others (Solid, Preact, Qwik, Astro, Lit apps) | Best effort | Plain custom elements | Covered by the plain-HTML test suite |

**Requirements**

- `FR-FW-1` Every component is usable in plain HTML with no build step.
- `FR-FW-2` Adapters are generated from the Custom Elements Manifest, never hand-written. Forms bindings are the only exception.
- `FR-FW-3` Each official framework has a sample app in the repo with smoke tests in CI.
- `FR-FW-4` An adapter adds at most 0.3 KB per component.
- `FR-FW-5` Public events are DOM `CustomEvent`s with typed `detail`. Adapters map them to framework idioms: `onChange` in React, `(uiChange)` in Angular, `@ui-change` in Vue.
- `FR-FW-6` IDE autocomplete works without adapters: ship VS Code custom data and JetBrains web-types files.

**Example: the same component in four stacks**

```html
<!-- Plain HTML -->
<ui-button variant="primary" loading>Save</ui-button>
```

```tsx
// React
<UiButton variant="primary" loading onClick={save}>Save</UiButton>
```

```html
<!-- Angular -->
<ui-button variant="primary" [loading]="saving()" (click)="save()">Save</ui-button>
<ui-input label="Email" formControlName="email"></ui-input>
```

```html
<!-- Vue -->
<ui-button variant="primary" :loading="saving" @click="save">Save</ui-button>
<ui-input label="Email" v-model="email"></ui-input>
```

**Watch item.** An open Angular pull request proposes reading Custom Elements Manifests in the compiler, which would give typed templates without wrappers ([angular/angular#69957](https://github.com/angular/angular/pull/69957)). If it lands, the Angular adapter can shrink to forms bindings only.

## Component inventory

v1.0 ships 58 components: 31 at P0 and 27 at P1. Another 13 at P2 follow in v1.x. P0 is needed for the beta (Phase 1), P1 for v1.0 GA (Phase 2), and P2 comes after GA (Phase 3).

**Foundations (shipped before any component)**

- Design tokens: colour, typography, spacing, radius, elevation, motion, z-index, breakpoints.
- Themes: light, dark, high contrast. Densities: compact, comfortable, spacious.
- Icon set (`@acme/icons`), focus-ring styles, optional base CSS and typography classes.

**Layout, actions, forms and data display**

| Category | Component | Tag | Priority | Key requirements |
| --- | --- | --- | --- | --- |
| Layout | Stack | `ui-stack` | P0 | Flex layout with token gaps, direction, wrap, alignment; also as CSS classes |
| Layout | Grid | `ui-grid` | P1 | Responsive columns, token gaps |
| Layout | Divider | `ui-divider` | P0 | Horizontal or vertical, optional label |
| Layout | Card | `ui-card` | P0 | Header, body, footer and media slots; clickable variant |
| Layout | App shell | `ui-app-shell` | P1 | Header, side nav, main and footer regions; responsive collapse; skip link |
| Layout | Split pane | `ui-split-pane` | P2 | Resizable panes, keyboard resizing, persisted size |
| Actions | Button | `ui-button` | P0 | Primary, secondary, tertiary, danger, ghost; sizes; loading; icon slots; `href` link mode; form submit and reset |
| Actions | Icon button | `ui-icon-button` | P0 | Accessible label required; optional tooltip |
| Actions | Button group | `ui-button-group` | P1 | Attached buttons, optional roving focus |
| Actions | Split / menu button | `ui-split-button` | P1 | Primary action plus a menu of related actions |
| Actions | Segmented control | `ui-segmented-control` | P1 | Single-choice toggle group, form-associated |
| Actions | Copy button | `ui-copy-button` | P2 | Clipboard API, success feedback |
| Forms | Field | `ui-field` | P0 | Label, hint, error and required marker for custom controls (built into all inputs) |
| Forms | Text input | `ui-input` | P0 | text, email, password, search, url, tel; prefix and suffix; clearable; password reveal; character count |
| Forms | Textarea | `ui-textarea` | P0 | Auto-resize, character count |
| Forms | Checkbox | `ui-checkbox`, `ui-checkbox-group` | P0 | Indeterminate state, group validation |
| Forms | Radio group | `ui-radio-group`, `ui-radio` | P0 | Arrow-key navigation, horizontal or vertical |
| Forms | Switch | `ui-switch` | P0 | On/off with a form value |
| Forms | Select | `ui-select` | P0 | Single select, typeahead, option groups, placeholder |
| Forms | Number input | `ui-number-input` | P1 | Min, max, step; locale formatting; stepper buttons |
| Forms | Combobox / autocomplete | `ui-combobox` | P1 | Async search, free-text option, virtualised options, match highlighting |
| Forms | Multi-select / tag input | `ui-multi-select` | P1 | Chips, select all, search, maximum selections |
| Forms | Date picker | `ui-date-picker` | P1 | Typed entry plus calendar; min, max, disabled dates; locale formats; ISO value |
| Forms | Date range picker | `ui-date-range-picker` | P1 | Presets (last 7 days, this quarter), two-month view |
| Forms | Calendar | `ui-calendar` | P1 | Standalone month grid with APG grid keyboard |
| Forms | File upload | `ui-file-upload` | P1 | Drag and drop, multiple files, type and size checks, progress, retry |
| Forms | Time picker | `ui-time-picker` | P2 | 12/24-hour by locale, step |
| Forms | Slider / range | `ui-slider` | P2 | One or two thumbs, marks, keyboard |
| Forms | OTP / PIN input | `ui-otp-input` | P2 | Paste support, `autocomplete="one-time-code"` |
| Forms | Colour picker | `ui-color-picker` | P2 | Swatches plus input, for theme builders |
| Data display | Icon | `ui-icon` | P0 | From `@acme/icons` or a custom set; decorative or labelled |
| Data display | Badge | `ui-badge` | P0 | Count and dot, status colours |
| Data display | Tag / chip | `ui-tag` | P0 | Removable, selectable |
| Data display | Tooltip | `ui-tooltip` | P0 | Hover and focus, delay, Escape closes, anchor positioning |
| Data display | Table | `ui-table` | P0 | Styled semantic table: sortable headers, row selection, sticky header, density; up to a few hundred rows |
| Data display | Data grid | `ui-data-grid` | P1 | Virtualised rows and columns; sort, filter, paginate; selection; resize, reorder and pin columns; inline edit; APG grid keyboard; server-side mode; features lazy-loaded |
| Data display | Avatar / avatar group | `ui-avatar`, `ui-avatar-group` | P1 | Image, initials, fallback; overflow count |
| Data display | Description list | `ui-description-list` | P1 | Key-value pairs, horizontal or vertical |
| Data display | Stat / KPI | `ui-stat` | P1 | Value, label, change with trend direction |
| Data display | Empty state | `ui-empty-state` | P1 | Icon, message, actions |
| Data display | List | `ui-list` | P1 | Selectable and actionable items, virtualisable |
| Data display | Tree view | `ui-tree` | P1 | Expand and collapse, lazy children, single or multi select, APG tree keyboard |
| Data display | Formatters | `ui-format-date`, `ui-format-number`, `ui-relative-time` | P1 | Built on `Intl`; no locale data shipped |
| Data display | Timeline / activity feed | `ui-timeline` | P2 | Events with icon, time and actor |
| Data display | Code / keyboard key | `ui-code`, `ui-kbd` | P2 | Inline code, shortcut display |

**Feedback, overlays, navigation and utilities**

| Category | Component | Tag | Priority | Key requirements |
| --- | --- | --- | --- | --- |
| Feedback | Alert / banner | `ui-alert` | P0 | Info, success, warning, error; dismissible; actions |
| Feedback | Toast | `ui-toast` + `toast()` API | P0 | Queue and stacking; auto-dismiss pauses on hover and focus; live region |
| Feedback | Progress bar | `ui-progress` | P0 | Determinate and indeterminate, label |
| Feedback | Spinner | `ui-spinner` | P0 | Sizes, accessible label |
| Feedback | Skeleton | `ui-skeleton` | P1 | Text, block, circle; respects reduced motion |
| Feedback | Progress ring | `ui-progress-ring` | P2 | Determinate circular progress |
| Overlays | Dialog | `ui-dialog` | P0 | Native `<dialog>`; sizes; focus trap and restore; Escape; cancelable close; `confirm()` and `alert()` helpers |
| Overlays | Popover | `ui-popover` | P0 | Popover API, placement, light dismiss, arrow |
| Overlays | Dropdown menu | `ui-menu`, `ui-menu-item` | P0 | Checkable items, groups, submenus, typeahead, APG menu keyboard |
| Overlays | Drawer / sheet | `ui-drawer` | P1 | Start, end or bottom; modal and non-modal |
| Overlays | Context menu | `ui-context-menu` | P2 | Right-click and Shift+F10 |
| Overlays | Hover card | `ui-hover-card` | P2 | Rich preview on hover and focus |
| Navigation | Link | `ui-link` | P0 | Standalone and inline, external-link indicator |
| Navigation | Tabs | `ui-tabs` | P0 | Automatic or manual activation, overflow scrolling, lazy panels |
| Navigation | Accordion / disclosure | `ui-accordion`, `ui-details` | P0 | Single or multiple open; built on native `<details>` where possible |
| Navigation | Pagination | `ui-pagination` | P0 | Page numbers, page-size select, total count |
| Navigation | Breadcrumbs | `ui-breadcrumbs` | P1 | Collapses middle items, marks the current page |
| Navigation | Side navigation | `ui-side-nav` | P1 | Nested groups, collapse to icons, active state |
| Navigation | Stepper / wizard | `ui-stepper` | P1 | Linear and non-linear, step status, validation hooks |
| Navigation | Toolbar | `ui-toolbar` | P2 | Roving tabindex, overflow menu |
| Navigation | Command palette | `ui-command-palette` | P2 | Fuzzy search, global shortcut, groups |
| Utilities | Theme scope | `ui-theme` | P0 | Theme, density and brand for a subtree |
| Utilities | Visually hidden | `ui-visually-hidden` | P0 | Screen-reader-only text |
| Utilities | Localisation registry | API in `@acme/ui-core` | P1 | Translations for built-in strings, per page or per subtree |
| Utilities | Virtualiser | `ui-virtual-list` + controller | P1 | Powers data grid, combobox and list |
| Utilities | Focus and keyboard controllers | Internal, in `@acme/ui-core` | P0 | Roving tabindex, focus trap, typeahead, shortcuts |

**Patterns (Storybook recipes, not new components, P1):** CRUD list page, filter bar, page header, settings page, sign-in form, multi-step wizard, dashboard layout, and empty, error and loading pages.

## Component API standard

Every component follows the same rules for naming, attributes, events, slots and styling, so a developer who learns one component can predict the rest. A lint rule or CI check enforces each rule where possible.

| Area | Rule |
| --- | --- |
| Naming | Tag `ui-<name>` (kebab-case); class `Ui<Name>`; files `<name>.ts`, `<name>.styles.ts`, `<name>.stories.ts`, `<name>.test.ts` |
| Attributes and properties | Primitive props (string, number, boolean) reflect to attributes. Arrays and objects are properties only. Booleans follow HTML: present means true |
| Shared prop names | `size` (`sm`, `md`, `lg`), `variant`, `disabled`, `readonly`, `required`, `loading`, `name`, `value`, `label`, `placeholder`; same names and meanings everywhere |
| Events | Form controls fire native-style `input` and `change`. Other public events use the `ui-` prefix (`ui-open`, `ui-close`, `ui-select`). All bubble and are composed; `detail` is typed; cancelable where there is a default action to prevent |
| Event timing | Events fire on user interaction only, never on programmatic property changes |
| Slots | Default slot for main content. Named slots use a fixed vocabulary: `prefix`, `suffix`, `label`, `hint`, `error`, `header`, `footer`, `actions`, `icon`, `media`, `trigger` (`media`: edge-to-edge image or video, added for `ui-card`, RFC-0011; `trigger`: the element that opens an overlay, added for `ui-popover`, RFC-0022) |
| Styling API | CSS custom properties `--ui-<component>-<property>`; `::part()` on key internal elements; `exportparts` through nested components; custom states with `:state()` |
| Forms | Inputs are form-associated (`ElementInternals`): `FormData`, `form.reset()`, `checkValidity()`, `setCustomValidity()`, native validation messages, `:user-invalid` styling |
| Controlled and uncontrolled | `value` property plus `defaultValue` attribute; adapters support controlled patterns (React state, Angular forms, Vue `v-model`) |
| Focus | `focus()` and `blur()` delegate to the inner control (`delegatesFocus`); visible ring only on `:focus-visible` |
| ARIA | Role and states set internally via `ElementInternals`; consumers never need to add ARIA for standard use |
| Methods | Small imperative API only (`show()`, `hide()`, `focus()`); animated methods return a Promise |
| Loading state | `:not(:defined)` styles reserve space before upgrade, so registration causes no layout shift |
| Side effects | No global listeners unless the component is open or active; all listeners removed on disconnect |
| Types and docs | JSDoc tags `@slot`, `@csspart`, `@cssprop`, `@fires`, `@property` on every public API; `HTMLElementTagNameMap` and event maps augmented |
| Dev warnings | Misuse warnings (missing label, deprecated prop) only in the `development` export condition; stripped from production builds |

**Example contract**

```html
<form>
  <ui-input name="email" type="email" label="Work email" required>
    <ui-icon slot="prefix" name="mail"></ui-icon>
    <span slot="hint">We'll send the invite here.</span>
  </ui-input>
  <ui-button type="submit" variant="primary">Invite</ui-button>
</form>

<style>
  ui-button { --ui-button-radius: 999px; }
  ui-input::part(control) { font-variant-numeric: tabular-nums; }
</style>
```

## Design tokens, theming and white-labelling

All visual decisions live in design tokens written in the W3C Design Tokens (DTCG) JSON format. Style Dictionary compiles them to CSS custom properties, TypeScript constants and JSON for Figma. Components never hard-code a colour, size or duration.

**Token tiers**

| Tier | Example | Who changes it |
| --- | --- | --- |
| Primitive | `--ui-color-blue-600`, `--ui-space-4` | Design-system team only |
| Semantic | `--ui-color-action-primary-bg`, `--ui-color-text-danger` | Themes and brands |
| Component | `--ui-button-primary-bg`, `--ui-input-height-md` | Consumers, for local overrides |

**Requirements**

- `FR-THEME-1` Themes: light (default), dark and high contrast. Auto mode follows `prefers-color-scheme`. Components set `color-scheme` correctly and support Windows forced-colours mode.
- `FR-THEME-2` Density: compact, comfortable (default) and spacious, switched by one attribute. Compact suits data-dense B2B screens and still keeps targets at least 24 × 24 px.
- `FR-THEME-3` White-label: a brand theme is generated from 10 or fewer inputs (primary colour, neutral colour, radius, font family, and so on). The full scale is derived automatically.
- `FR-THEME-4` Runtime switching: change theme, brand or density without a reload, and scope them to a subtree with `<ui-theme>` (for example, a tenant preview inside an admin app).
- `FR-THEME-5` Contrast check: CI checks every semantic text and background pair in every theme. Text needs at least 4.5:1 and UI parts at least 3:1, or the build fails.
- `FR-THEME-6` Cascade layers: global CSS (tokens, base, utilities) ships inside `@layer ui`, so consumer CSS wins without specificity fights.
- `FR-THEME-7` Typography: system font stack by default (no font download); any web font can be configured.
- `FR-THEME-8` Tailwind interop: export tokens as a Tailwind v4 `@theme` file so utility classes and components share one palette (P1).
- `FR-THEME-9` Figma: tokens sync to Figma Variables, and a Figma component kit mirrors the code components (P1).
- `FR-THEME-10` Theme builder: a Storybook page where designers pick brand inputs and export a theme file (P2).

## Accessibility requirements

Every component meets WCAG 2.2 AA in every theme and density. Automated and manual tests verify this, and an Accessibility Conformance Report (VPAT) is published for B2B procurement.

**Standards:** WCAG 2.2 AA; WAI-ARIA 1.2 and the ARIA Authoring Practices Guide (APG) patterns; EN 301 549, which underpins the European Accessibility Act; US Section 508.

**Requirements**

- `NFR-A11Y-1` Keyboard: every interactive component is fully operable by keyboard, following its APG pattern. Each docs page publishes a key map.
- `NFR-A11Y-2` Focus: modal overlays trap focus and restore it on close. The focus indicator has at least 3:1 contrast and is never hidden behind sticky headers (WCAG 2.4.11).
- `NFR-A11Y-3` Target size: at least 24 × 24 CSS px (WCAG 2.5.8), including in compact density.
- `NFR-A11Y-4` Names, roles, states: set through `ElementInternals`. Toasts and validation messages use live regions.
- `NFR-A11Y-5` Cross-shadow-root references: `aria-labelledby` and `<label for>` cannot point into another shadow root today. Components therefore own their labels and descriptions internally (`label` prop or slot). Use ARIA element reflection where supported, and adopt Reference Target as browsers ship it. Chromium posted its intent to ship in June 2026 ([blink-dev](https://groups.google.com/a/chromium.org/g/blink-dev/c/eBx3sXIfJnw)).
- `NFR-A11Y-6` Motion: honour `prefers-reduced-motion`; no information carried by animation alone.
- `NFR-A11Y-7` Forced colours and high contrast: tested in Windows high-contrast mode; system colour keywords used there.
- `NFR-A11Y-8` Zoom and reflow: usable at 400% zoom and 320 px viewport width.
- `NFR-A11Y-9` Automated checks: axe-core runs on every story, in every theme, in CI. Critical and serious violations block the merge.
- `NFR-A11Y-10` Documentation: each component page lists keyboard support, ARIA usage and the consumer's responsibilities (for example, "give icon buttons a label").

**Manual screen-reader matrix** (run for every new or changed component before release)

| Screen reader | Browser | Platform |
| --- | --- | --- |
| NVDA | Firefox and Chrome | Windows |
| JAWS | Chrome | Windows |
| VoiceOver | Safari | macOS and iOS |
| TalkBack | Chrome | Android |
| Narrator | Edge | Windows (smoke test) |

## Performance and bundle-size budgets

Every entry point has a hard size budget checked in CI. A pull request that goes over budget fails, unless it includes a reviewed budget change.

**Size budgets** (minified + brotli, measured per entry point; initial values, set from the Phase 0 baseline)

| Item | Budget |
| --- | --- |
| Base runtime: Lit + base `@acme/ui-core` modules (base element, form mixin, registration, slot controller, glyphs, style helpers) | ≤ 7 KB |
| Each other shared core controller (overlay ≤ 2 KB, localise, presence, announcer, roving focus, typeahead, virtualiser) | ≤ 1.5 KB each |
| Whole shared runtime: Lit + every core module the components use | ≤ 13 KB (12 KB until the ADR-013 amendment in P2-13, for the date helpers) |
| Simple component (button, badge, icon, divider) | ≤ 1.5 KB each |
| Medium component (input, select, tabs, dialog, menu) | ≤ 4 KB each |
| Complex component (date picker, combobox) | ≤ 8 KB each |
| Data grid core (filters, editing and export load on demand) | ≤ 20 KB |
| All P0 components together | ≤ 45 KB |
| Token CSS, one theme | ≤ 6 KB |
| Framework adapter overhead | ≤ 0.3 KB per component |

**Runtime requirements**

- `NFR-PERF-1` Zero layout shift from component upgrade (no CLS contribution).
- `NFR-PERF-2` No long task over 50 ms while defining and upgrading a page of 200 components on a mid-tier laptop.
- `NFR-PERF-3` Component event handlers finish within 16 ms. The reference app meets the "good" INP threshold of 200 ms on a mid-tier phone.
- `NFR-PERF-4` Data grid: 100,000 rows × 20 columns, virtualised, scrolls at 60 fps and renders first in 100 ms or less.
- `NFR-PERF-5` No memory leaks: heap returns to within 5% of baseline after 1,000 mount and unmount cycles.

**Engineering rules**

- One shared `CSSStyleSheet` per component class (adopted stylesheets), never one per instance.
- No runtime dependency besides Lit without an RFC and size review.
- Tree-shaking: per-component `exports` subpaths, accurate `sideEffects`, one file per icon.
- Lazy loading: the CDN autoloader defines components the first time they appear. Heavy sub-features (grid filters, locale data) load on demand.
- No polyfills shipped; output targets ES2022.
- Animations use CSS `transform` and `opacity` only.

**Measurement:** size-limit posts a size diff on every pull request. Tachometer render benchmarks run in CI and fail on a regression over 5%. Lighthouse CI runs on the reference app. Each release publishes a bundle report.

**Competitor comparison:** every pull request also runs a report-only comparison against popular web component libraries (Web Awesome, Shoelace, Material Web, pinned versions): bundle size (min+brotli) and render time of the same components, measured in the same job and browser. heliumui must be smaller and faster than each of them for every comparable component; where it is not, the gap is fixed or explained before GA. Any heliumui number that gets worse than on `main` is reduced in the same pull request or explicitly accepted with a label. The pull request's and `main`'s builds are measured in pairs, back to back in the same job, so the speed of the CI machine cannot make a pull request look slower than it is.

## Internationalisation and RTL

The library ships English strings only and no locale data. Formatting uses the browser's `Intl` APIs, so supporting a new language adds translations, not kilobytes of code.

- `FR-I18N-1` Built-in strings ("Close", "Next month", "Rows per page") come from a translation registry. Consumers set translations globally or per subtree; the `lang` attribute selects the locale.
- `FR-I18N-2` Numbers, dates, relative times, lists and plurals use `Intl.NumberFormat`, `Intl.DateTimeFormat`, `Intl.RelativeTimeFormat`, `Intl.ListFormat` and `Intl.PluralRules`.
- `FR-I18N-3` Date components respect locale conventions (first day of week, date order) and take ISO 8601 values. Time zones are explicit, never assumed.
- `FR-I18N-4` RTL: all styles use CSS logical properties (`margin-inline-start`, not `margin-left`). Direction-implying icons mirror. `dir` is inherited from the page.
- `FR-I18N-5` Layouts tolerate 40% longer strings. A pseudo-localisation story in Storybook checks for clipping.
- `FR-I18N-6` Storybook has an RTL toolbar toggle, and visual tests run in both LTR and RTL.

## SSR, browser support and compatibility

The library supports the last two major versions of Chrome, Edge, Firefox and Safari (macOS and iOS), plus current Firefox ESR. Newer platform features are used as progressive enhancements with a tested fallback.

**Browser policy**

- `NFR-COMPAT-1` Default rule: use a web feature only once it is Baseline "widely available". Anything newer needs feature detection and a fallback.
- `NFR-COMPAT-2` Not supported: Internet Explorer, pre-Chromium Edge, any browser without native custom elements and Shadow DOM.
- `NFR-COMPAT-3` The supported browser list lives in one `browserslist` config, used by build, lint and test.

**Newer platform features and their fallbacks**

| Feature | Used for | Status | Fallback |
| --- | --- | --- | --- |
| `<dialog>` and Popover API | Overlays in the top layer | Baseline | None needed |
| `ElementInternals` (form-associated elements) | All form controls | Baseline | None needed |
| Declarative Shadow DOM | Server rendering | Baseline | Client-side render |
| Custom states `:state()` | Styling states | Baseline | Reflected attributes |
| CSS anchor positioning | Tooltips, menus, popovers | Baseline newly available since Firefox 147, January 2026 ([web.dev](https://web.dev/blog/web-platform-01-2026)); some Shadow DOM edge cases remain | Small lazy-loaded JS positioning |
| Scoped custom element registries | Two library versions on one page (micro-frontends) | Chrome and Edge 146, Safari 26 ([Chrome for Developers](https://developer.chrome.com/blog/scoped-registries)); Firefox intent to ship, September 2026 ([Mozilla](https://groups.google.com/a/mozilla.org/g/dev-platform/c/lYP_ZPcrKOg)) | Register with a custom tag prefix |
| Reference Target (cross-root ARIA) | `<label for>` and `aria-labelledby` into Shadow DOM | Chromium intent to ship, June 2026 | Components label themselves internally |

**Server-side rendering**

- `FR-SSR-1` Components can render to Declarative Shadow DOM on the server (via `@lit-labs/ssr`) for Next.js, Nuxt, Astro and Angular SSR, and hydrate without mismatch.
- `FR-SSR-2` Without SSR, components render on the client. Shipped `:not(:defined)` CSS reserves their space, so there is no flash or layout shift.
- `FR-SSR-3` No module touches `window` or `document` at import time. A lint rule and a Node import test enforce this.
- `FR-SSR-4` Each docs page states the component's SSR level: full, or client only.

**Other compatibility**

- Strict Content Security Policy: no inline scripts, no `eval`; styles use constructable stylesheets. A CI test page runs under a strict CSP.
- Trusted Types compatible.
- Works inside iframes, host Shadow DOM, and micro-frontend setups (Module Federation, single-spa).

## Testing strategy

Every component ships with unit, interaction, accessibility and visual tests. They run in real Chromium, Firefox and WebKit on every pull request, and coverage must stay at 90% of lines or more. Real browsers matter because jsdom does not fully implement Shadow DOM, `ElementInternals` or layout; Vitest Browser Mode became stable in Vitest 4.0 ([VoidZero](https://voidzero.dev/posts/announcing-vitest-4)).

| Layer | Tool | Scope | Merge gate |
| --- | --- | --- | --- |
| Unit and component | Vitest 4 Browser Mode with the Playwright provider | Props, attributes, events, form behaviour, keyboard, edge cases | ≥ 90% lines, ≥ 85% branches, all 3 engines |
| Interaction | Storybook play functions run through `@storybook/addon-vitest` | User flows for every story | All stories pass |
| Accessibility | axe-core (Storybook a11y addon in the Vitest run) plus keyboard specs | Every story, every theme | 0 critical or serious violations |
| Visual regression | Vitest `toMatchScreenshot` (or Chromatic) | Every story × light/dark × LTR/RTL | Diffs approved by a reviewer |
| Cross-framework | Playwright end-to-end on React, Angular, Vue and plain-HTML sample apps | Rendering, props, events, forms (`ngModel`, `v-model`, React controlled inputs) | Smoke suite on PR, full suite nightly |
| SSR | Node render plus hydration check | Declarative Shadow DOM output, no hydration mismatch | Every SSR-capable component |
| Types | `tsc` plus `expect-type` | Public types, event maps, adapter types | No type regressions |
| API surface | Custom Elements Manifest diff | Removed or renamed props, events, slots, parts, CSS properties | Breaking change needs a major changeset |
| Performance | Tachometer, size-limit | Render benchmarks, bundle size | ≤ 5% regression, within budget |
| Package integrity | publint, Are The Types Wrong | `exports` map, type resolution (bundler, node16) | Must pass |
| Mutation testing (P2) | Stryker | `@acme/ui-core` utilities | Score ≥ 70% |

**Test conventions**

- Test and story files sit next to the component: `button.test.ts`, `button.stories.ts`.
- Tests find elements by role and label, like a user would, not by internal DOM structure.
- No snapshot-only tests. Tests are deterministic: fake timers, no network.
- Every bug fix adds a regression test that fails before the fix.

## Storybook, documentation and Vercel deployment

Storybook 10 (Web Components + Vite) is both the workshop and the public documentation site. It is built as static files and deployed to Vercel, with a preview URL on every pull request. Storybook 10 is ESM-only ([Storybook](https://storybook.js.org/blog/storybook-10/)), which suits an ESM-only library.

**Setup**

- Framework: `@storybook/web-components-vite`, Storybook 10.x ([docs](https://storybook.js.org/docs/get-started/frameworks/web-components-vite)).
- Addons: Docs (autodocs), a11y, Vitest, Themes (theme, density and brand switcher), Viewport, Measure and Outline, Backgrounds, Pseudo-states, an RTL toolbar toggle; Designs for Figma frames (P1).
- API tables are generated from `custom-elements.json`, so docs cannot drift from code.
- Storybook builds in CI in under 3 minutes.

**Every component docs page has**

1. Overview: what it is, when to use it, when not to.
2. Live playground with controls.
3. Variants, sizes and states.
4. Usage tabs: HTML, React, Angular, Vue.
5. API tables: properties, attributes, events, slots, CSS parts, CSS custom properties, methods.
6. Accessibility: keyboard map, ARIA behaviour, consumer responsibilities.
7. Do and don't examples.
8. Size badge, browser and SSR support level, changelog, related components.

**Site sections:** Getting started (one guide per framework); Foundations (tokens with contrast values, typography, spacing, motion, icon gallery with search); Theming and white-label guide; Forms integration; SSR; Micro-frontends and versioning; Patterns (B2B page recipes); Migration guides; Contributing; Changelog.

**AI readiness (P2):** publish `custom-elements.json` and an `llms.txt` with the docs, so coding assistants generate correct usage.

**Vercel deployment requirements**

- `FR-DOCS-1` Vercel project with Root Directory `apps/docs`, build command running `storybook build` through Turborepo (so library packages build first), output directory `storybook-static`, framework preset "Other" ([Vercel guide](https://vercel.com/kb/guide/storybook-with-vercel)).
- `FR-DOCS-2` Every pull request gets a preview deployment, posted as a PR comment by the Vercel GitHub integration.
- `FR-DOCS-3` Production deploys from `main` after each release, on a custom domain (placeholder `ui.acme.com`).
- `FR-DOCS-4` Skip builds when nothing relevant changed (ignored build step with `npx turbo-ignore`).
- `FR-DOCS-5` Versioned docs: `latest` plus the previous major on its own subdomain.
- `FR-DOCS-6` If the docs must stay private, turn on Vercel Deployment Protection (password or SSO).
- `FR-DOCS-7` Long-term caching for hashed assets and security headers via `vercel.json`.

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": null,
  "installCommand": "pnpm install --frozen-lockfile",
  "buildCommand": "pnpm turbo run build-storybook --filter=docs",
  "outputDirectory": "storybook-static",
  "ignoreCommand": "npx turbo-ignore",
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    }
  ]
}
```

Optional: Chromatic for visual review and hosting (paid) if the team prefers its review workflow to self-hosted screenshot tests.

## Repository, tooling and packaging

One pnpm + Turborepo monorepo holds the tokens, components, adapters, docs and sample apps. One pull request can then change a component, its adapters, its docs and its tests together.

```text
/
├─ packages/
│  ├─ tokens/       @acme/tokens       DTCG JSON → CSS variables, TS, JSON
│  ├─ core/         @acme/ui-core      base class, controllers, utilities
│  ├─ components/   @acme/ui           all web components
│  ├─ icons/        @acme/icons        one file per SVG icon
│  ├─ react/        @acme/ui-react     generated
│  ├─ angular/      @acme/ui-angular   generated + ControlValueAccessors
│  └─ vue/          @acme/ui-vue       generated types + v-model
├─ apps/
│  ├─ docs/         Storybook, deployed to Vercel
│  ├─ playground-react/  playground-angular/  playground-vue/  playground-html/
│  └─ benchmarks/
├─ tools/           generators, CEM plugins, scripts
└─ .github/         workflows, issue and PR templates, CODEOWNERS
```

**Tooling**

| Concern | Choice |
| --- | --- |
| Package manager | pnpm workspaces, pinned via `packageManager` (Corepack) |
| Task runner and cache | Turborepo with remote cache; affected-only tasks |
| Language | TypeScript, `strict` |
| Build | Vite library mode (one entry per component) |
| Component metadata | `@custom-elements-manifest/analyzer` with plugins for React, Angular, Vue, VS Code and JetBrains output |
| Lint | ESLint flat config with `eslint-plugin-lit`, `eslint-plugin-wc`, `eslint-plugin-lit-a11y`; Stylelint for CSS |
| Format | Prettier |
| Git hooks | Lefthook + lint-staged; commitlint (Conventional Commits) |
| Versioning and changelogs | Changesets |
| Dependency updates | Renovate, grouped weekly |
| Scaffolding | `pnpm new:component <name>` creates component, styles, story, test, docs page and size-limit entry |
| Editor support | Recommended VS Code extensions (lit-plugin); generated VS Code custom data and JetBrains web-types |
| Node | Active LTS, pinned in `.nvmrc` and `engines` |

**Packaging and distribution**

- `FR-PKG-1` ESM only (`"type": "module"`), ES2022, readable unminified output with source maps for npm. Consumer bundlers minify.
- `FR-PKG-2` `exports` map with one subpath per component (`@acme/ui/button`). The `types` condition comes first; a `development` condition carries dev-mode warnings.
- `FR-PKG-3` Two entries per component: `button.js` defines `<ui-button>`, and `button/class.js` exports the class only, for custom prefixes and scoped registries.
- `FR-PKG-4` `sideEffects` lists only the defining entries and CSS files, so everything else tree-shakes.
- `FR-PKG-5` The package includes `custom-elements.json`, `vscode.html-custom-data.json` and `web-types.json`.
- `FR-PKG-6` CDN build: minified bundles and an autoloader, served from jsDelivr or unpkg, with SRI hashes published per release.
- `FR-PKG-7` Theme CSS files are importable: `@acme/tokens/light.css`, `dark.css`, `high-contrast.css`.
- `FR-PKG-8` A new developer gets a working local setup with `pnpm install && pnpm dev` in under 5 minutes.

## CI/CD and automation

GitHub Actions runs every check below automatically. No change merges with a red check, and releases need no manual steps beyond merging the version pull request.

**On every pull request** (affected packages only, via Turborepo)

1. Install with the pnpm store and Turborepo remote cache.
2. Validate: ESLint, Stylelint, Prettier check, TypeScript, commitlint on the PR title, and a changeset present when a package changed.
3. Build packages, regenerate the Custom Elements Manifest, adapters and IDE data; fail if generated files are out of date.
4. Test in Chromium, Firefox and WebKit: unit, interaction and accessibility tests; upload coverage and enforce the gate.
5. Visual regression on changed stories; a reviewer approves any diff.
6. Quality gates: size-limit (with a PR comment showing the diff), publint, Are The Types Wrong, API surface diff, token contrast check.
7. Cross-framework smoke tests on the React, Angular, Vue and plain-HTML playgrounds.
8. Build Storybook and deploy a Vercel preview; the preview URL is posted on the PR.
9. Security: dependency review, CodeQL, license check.
10. Required reviews from CODEOWNERS; new components also need design and accessibility sign-off.

**On merge to `main`**

1. The Changesets bot opens or updates a "Version packages" pull request with the changelog.
2. A `next` prerelease is published to npm, and the Storybook `next` site is deployed.

**On merging the version pull request (release)**

1. Publish to npm with provenance through npm trusted publishing (OIDC); no long-lived npm tokens.
2. Create the Git tag and GitHub release with notes.
3. Deploy production Storybook on Vercel.
4. Publish CDN assets and SRI hashes; attach a CycloneDX SBOM to the release.
5. Post the release notes to the consumers' Slack or Teams channel.

**Scheduled**

- Nightly: full browser matrix, full visual suite, framework matrix (React 18 and 19; Angular current and previous; Vue latest), benchmark trend report.
- Weekly: Renovate dependency PRs; auto-merge green patch updates to dev dependencies.
- Monthly: manual accessibility review of changed components and a budget review.

**Repository hygiene:** branch protection with required checks, issue and PR templates, auto-labelling, auto-assignment of reviewers, and Dependabot security alerts.

## Security, compliance and supply chain

With one runtime dependency (Lit) and no telemetry, the library keeps its attack surface small. Its releases are verifiable from source to npm.

- `NFR-SEC-1` No unsafe HTML: Lit templates escape by default. Any prop that renders HTML is opt-in, named as such (for example `unsafe-html`), and documented.
- `NFR-SEC-2` Compatible with strict CSP and Trusted Types (see Compatibility).
- `NFR-SEC-3` No telemetry, analytics or network calls of any kind inside the library.
- `NFR-SEC-4` Supply chain: npm trusted publishing with provenance, 2FA for all maintainers, frozen lockfile, dependency review on every PR, OpenSSF Scorecard of 7 or higher.
- `NFR-SEC-5` SBOM (CycloneDX) and signed Git tags on every release.
- `NFR-SEC-6` Vulnerability handling: `SECURITY.md` with private reporting. Fix critical issues within 7 days and high issues within 30 days.
- `NFR-SEC-7` Licences: all dependencies and icons are permissive (MIT, ISC, Apache-2.0), checked in CI.
- `NFR-SEC-8` Compliance evidence for B2B buyers: ACR/VPAT per major release, SBOM, a security policy and this browser support policy, all linked from the docs site.

## Versioning, governance and support

The library follows strict semantic versioning, and B2B consumers get a predictable support window. A major version comes at most once a year, and the previous major gets fixes for 12 months.

**Versioning**

- A breaking change is anything that removes or renames a tag, property, attribute, event, slot, CSS part or CSS custom property. Changing default behaviour, or dropping a browser or framework version, is also breaking.
- Cadence: patches as needed, a minor every 2–4 weeks, a major at most once a year.
- Release channels: `latest`, `next` (prerelease) and optional per-PR snapshot builds.
- Deprecation: mark it deprecated in a minor release, with a dev-mode console warning, a docs note and a codemod where feasible. Remove it in the next major, at least 6 months later.
- LTS: the previous major receives security and critical fixes for 12 months after the next major ships.
- Codemods (ast-grep or jscodeshift) ship with every major.

**Governance**

- A core team owns the library. Product teams contribute through pull requests.
- RFCs are required for new components and breaking changes. They are Markdown files in `docs/rfcs/`, approved by merging their pull request (ADR-0014). The template covers the problem, the API proposal, accessibility, size impact and alternatives considered.
- Every new component passes design review and accessibility review before merge.
- CODEOWNERS maps each package to its reviewers.

**Contribution and support**

- `CONTRIBUTING.md`, a code of conduct, a component-proposal issue template and good-first-issue labels.
- Support through GitHub Discussions and a team chat channel, plus weekly office hours for adopting teams.
- Triage targets: P1 bugs within 2 business days, other issues within 5.

## Definition of Done (per component)

A component is released only when every item below is true. Copy this checklist into each component's tracking issue.

- [ ] RFC or API proposal approved: props, events, slots, parts, CSS custom properties
- [ ] Follows the Component API standard; JSDoc complete, so the manifest and API tables are complete
- [ ] Styles use tokens only; correct in light, dark and high contrast, and in all three densities
- [ ] Form-associated with validation and reset (input components)
- [ ] Keyboard support matches the APG pattern; focus management verified
- [ ] 0 axe violations in all stories; manual check with NVDA and VoiceOver at minimum
- [ ] RTL verified; all built-in strings translatable
- [ ] Unit and interaction tests at ≥ 90% line coverage, passing in Chromium, Firefox and WebKit
- [ ] Visual baselines for every variant, state and theme
- [ ] Within its size budget, with a size-limit entry added
- [ ] SSR-safe import; SSR level documented
- [ ] Verified in the React, Angular and Vue playgrounds, including forms binding
- [ ] Storybook docs page complete, with HTML, React, Angular and Vue examples
- [ ] Changeset added
- [ ] Design sign-off (matches Figma) and accessibility sign-off

## Roadmap and milestones

v1.0 GA lands about 24 weeks after kickoff, in four phases, each closed by a gate. The estimate assumes 3–4 front-end engineers, 1 designer, and half-time accessibility and QA specialists; a smaller team stretches Phases 1 and 2.

&#91;embedded content: Roadmap to v1.0 · 4 phases, 4 gates (bands not to scale)\]

A phase starts only when the gate before it passes. If a gate slips, scope moves to the next phase rather than the gate criteria loosening.

After GA, Phase 3 delivers the 13 P2 components and extras (theme builder, AI-ready docs, tree data in the grid) in quarterly minor releases.

## Risks and mitigations

The biggest risks are data-grid scope creep and low adoption. Both are handled by phasing and by working with a pilot team from week 1.

| Risk | Impact | Likelihood | Mitigation |
| --- | --- | --- | --- |
| Data grid scope creep delays v1.0 | High | High | Own package; core first, features lazy-loaded and phased; decide early whether to build on a headless grid engine |
| Low adoption: teams keep their current kits | High | Medium | Pilot team from week 1; migration guides and codemods; office hours; publish size and speed comparisons; example pages of whole screens (catalogue, dashboards, admin, checkout) to start from |
| Maintainer bandwidth for about 70 components | High | Medium | Strict priorities, generators, heavy automation, contribution model |
| Cross-shadow ARIA limits (labels, descriptions) | High | Medium | Components own their labels; ARIA element reflection; adopt Reference Target as it ships; screen-reader matrix |
| Framework friction (Angular typing and forms, React 18 events) | High | Medium | Generated typed wrappers and `ControlValueAccessor`s; React 19 native support; playground tests in CI |
| Bundle growth over time | Medium | High | CI budgets, RFC for any new dependency, monthly budget review |
| Two library versions collide in micro-frontends | Medium | Medium | Scoped registries where supported; custom-prefix registration; a dev warning when two versions load |
| Shadow DOM styling limits frustrate consumers | Medium | Medium | Rich CSS custom properties, parts and `exportparts`; documented recipes; slots as escape hatches |
| Lit SSR is still a Labs package | Medium | Medium | Client-render fallback with no layout shift; SSR level per component; track `@lit-labs/ssr` |
| Anchor positioning quirks inside Shadow DOM | Medium | Medium | Feature detection plus lazy JS fallback; cross-browser visual tests |

## Open questions and decisions needed

The first four questions block Phase 0 and should be answered at kickoff. The rest can be settled during Phase 0.

- [ ] **Name, npm scope and tag prefix.** Placeholders here: `@acme/ui` and `ui-`.
- [ ] **Open source or internal?** Open source means MIT and public npm. Internal means a private registry (GitHub Packages, Artifactory) and private docs.
- [ ] **Team size and target GA date.** The 24-week plan assumes the team in the Roadmap section.
- [ ] **Design source of truth.** Is there an existing brand and Figma library, and who owns design decisions?
- [ ] **Lit vs Stencil.** Lit is recommended. Confirm with a one-week Phase 0 spike: build Button and Select in both, then compare size, DX and adapter output.
- [ ] **Official framework list and minimum versions.** Proposed: React 18+, Angular 17+, Vue 3.4+, Svelte 5.
- [ ] **Data grid: build or wrap?** Building in-house gives the smallest size and full control. Wrapping a headless engine (for example TanStack Table core) is faster to ship.
- [ ] **Icon set.** Adopt an open-source set (for example Lucide, ISC licence) or draw a custom one?
- [ ] **Visual regression tool.** Self-hosted Vitest screenshots (free) or Chromatic (paid, better review UI)?
- [ ] **Docs access.** Public Storybook, or protected with Vercel Deployment Protection?
- [ ] **Charts.** Stay out of scope, or ship a thin themed wrapper around one chosen chart library?
- [ ] **Customer browser constraints.** Do any enterprise customers run locked-down or older browsers that the support policy must cover?

## Appendix: glossary and sources

**Glossary**

| Term | Meaning |
| --- | --- |
| Web Components | Browser standards (Custom Elements, Shadow DOM, templates) for reusable HTML elements that work in any framework |
| Shadow DOM | An encapsulated DOM and style scope inside an element |
| Declarative Shadow DOM (DSD) | Shadow DOM written in server-rendered HTML, so SSR works without JavaScript |
| Form-associated custom element | A custom element that takes part in native forms through `ElementInternals` |
| Custom Elements Manifest (CEM) | A JSON description of a library's elements, used to generate docs, types and wrappers |
| APG | WAI-ARIA Authoring Practices Guide: keyboard and ARIA patterns for common widgets |
| Baseline | The web-platform label for features that work in all major browsers |
| DTCG | W3C Design Tokens Community Group format for design tokens |
| ACR / VPAT | Accessibility Conformance Report, often written on the VPAT template; requested in B2B procurement |
| SBOM | Software Bill of Materials: the list of components inside a release |

**Sources** (checked 26 Nov 2026)

- [Lit](https://lit.dev/): runtime size (about 5 KB minified and compressed)
- [Lit moves to the OpenJS Foundation](https://openjsf.org/blog/lit-moves-to-openjs-foundation)
- [Storybook 10 release](https://storybook.js.org/blog/storybook-10/)
- [Storybook for Web Components with Vite](https://storybook.js.org/docs/get-started/frameworks/web-components-vite)
- [Vitest 4.0 announcement](https://voidzero.dev/posts/announcing-vitest-4): Browser Mode stable, visual regression
- [Deploying Storybook with Vercel](https://vercel.com/kb/guide/storybook-with-vercel)
- [New to the web platform in January 2026](https://web.dev/blog/web-platform-01-2026): anchor positioning Baseline
- [Scoped custom element registries](https://developer.chrome.com/blog/scoped-registries): Chrome 146, Safari 26
- [Mozilla intent to ship: scoped registries](https://groups.google.com/a/mozilla.org/g/dev-platform/c/lYP_ZPcrKOg)
- [Chromium intent to ship: Reference Target](https://groups.google.com/a/chromium.org/g/blink-dev/c/eBx3sXIfJnw)
- [Angular PR #69957: Custom Elements Manifest support](https://github.com/angular/angular/pull/69957)
- [Rewriting AgnosticUI with Lit (Frontend Masters)](https://frontendmasters.com/blog/post-mortem-rewriting-agnosticui-with-lit-web-components/): React 19 custom-element support
