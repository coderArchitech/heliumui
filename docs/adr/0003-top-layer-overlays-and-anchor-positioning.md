---
status: accepted
date: 2026-11-28
decision-makers: Engineering lead (TBD), platform engineering
consulted: Accessibility, Design
informed: Adopting product teams
---

# ADR-003: Overlays use `<dialog>` and the Popover API, placed with CSS anchor positioning and a lazy JS fallback

## Context and Problem Statement

Popovers, menus, select listboxes, tooltips, dialogs, drawers and toasts must appear above everything else, escape `overflow: hidden` and stacking contexts in the host app, dismiss correctly, and keep focus and screen-reader semantics right. Traditional libraries portal overlay content to `<body>` and manage z-index scales. Overlay content here must stay inside the component's shadow root (ADR-001). How are overlays layered and positioned?

## Decision Drivers

* PRD principle 2, "Platform first": native `<dialog>`, Popover API and anchor positioning before JavaScript.
* No portals: portalled content leaves the shadow root, breaking styles, slots and ARIA relationships (`NFR-A11Y-5`, TDD §12).
* No z-index wars between libraries and micro-frontends.
* Focus trap and restore for modals (`NFR-A11Y-2`); Escape and light dismiss.
* Size: overlay code is shared by many components (`ui-popover`, `ui-menu`, `ui-select`, `ui-tooltip`, date picker); positioning fallback budget 1.5 KB (TDD §11).
* Browser support: Popover and `<dialog>` are Baseline; anchor positioning is Baseline newly available (January 2026) with Shadow DOM edge cases (PRD "Newer platform features", `NFR-COMPAT-1`).

## Considered Options

* Top layer (Popover API, modal `<dialog>`) + CSS anchor positioning + lazily loaded JS fallback positioner
* Top layer + JS positioning library always (for example Floating UI)
* Portal to `<body>` + z-index token scale + JS positioning

## Decision Outcome

Chosen option: "Top layer + CSS anchor positioning + lazy JS fallback", because it removes portals and z-index entirely, keeps panel and anchor in one shadow root, and pays for JavaScript positioning only in browsers that lack anchor positioning.

Rules (TDD §11):

* Popover, menu, select listbox, date picker panel: `popover="auto"` (native light dismiss).
* Tooltip, hover card, non-modal drawer, toast region: `popover="manual"` with listeners added only while open.
* Dialog, alert dialog, modal drawer: `<dialog>` + `showModal()`; Escape becomes a cancelable `ui-close` with `detail.source = 'escape'`.
* Anchor and panel live in the same shadow root; every instance may reuse `anchor-name: --ui-anchor` because each shadow root is its own tree scope.
* `OverlayController` (core) handles show/hide/toggle, `open` + `:state(open)`, focus record and restore, and `ui-open`/`ui-close`. If `CSS.supports('anchor-name: --a')` is false, it dynamically imports `@heliumui/core/position-fallback` on first open.
* The fallback reads rectangles once per frame, flips block then inline, shifts within an 8 px viewport margin, writes `translate` only, and listens to scroll/resize only while open.
* Stacking edge cases: the toast region re-shows itself when a dialog opens, to stay above it; submenus render inside the parent menu's panel.

### Consequences

* Good, because overlays are never clipped by host `overflow` or stacking contexts, and there is no z-index token for overlays.
* Good, because native semantics (modal inertness, Escape, light dismiss) come from the browser.
* Good, because browsers with anchor positioning download no positioning code.
* Bad, because top-layer order is insertion order, which needs the toast-over-modal workaround.
* Bad, because two code paths (CSS and JS fallback) need cross-browser visual tests.
* Bad, because anchor positioning inside Shadow DOM and nested `popover="auto"` across shadow roots have known edge cases that must be proven (spike S4); the documented fallback for submenus is `popover="manual"` with in-house outside-click handling.

### Confirmation

* Review checklist: Popover API or `<dialog>` only; no portals or z-index; anchor and panel in one shadow root; `OverlayController`/`PresenceController` used.
* Playwright and visual tests run in Chromium, Firefox and WebKit, covering both the CSS and the fallback path (TDD §21).
* Benchmark `dialog-cycle-100` (TDD §25); memory-leak runs check listeners are removed after close (`NFR-PERF-5`).

## Pros and Cons of the Options

### Top layer + CSS anchor positioning + lazy JS fallback

* Good, because it is the smallest option in modern browsers and follows "Platform first".
* Neutral, because the fallback is in-house code (about 1.5 KB) that the team owns.
* Bad, because anchor positioning is new and has engine differences.

### Top layer + JS positioning library always

* Good, because there is one positioning code path and a mature library.
* Bad, because it adds a runtime dependency beyond Lit (PRD principle 4, needs an RFC) and ships positioning code to browsers that do not need it.

### Portal to `<body>` + z-index scale

* Good, because it is the familiar pattern from framework-specific kits.
* Bad, because portalled content leaves the shadow root: slots, styles and ARIA references break (`NFR-A11Y-5`).
* Bad, because z-index scales collide between micro-frontends and host apps.

## More Information

* PRD: ADR-003, principle 2, `NFR-A11Y-2`, "Newer platform features and their fallbacks", risk "Anchor positioning quirks inside Shadow DOM".
* TDD: §7 (`OverlayController`, `PresenceController`, `position-fallback`), §11 (overlay types, dialog specifics, stacking), §12 (overlay placement rule), §28 spike S4.
* Spike S4 (anchor positioning in Shadow DOM, nested auto popovers across shadow roots, toast-over-modal ordering) confirms the fallbacks; it does not reopen this decision. If S4 changes a fallback, record it as a new ADR that amends this one.
