# Spike S4: anchor positioning in Shadow DOM, nested popovers, toast over modal

| | |
| --- | --- |
| Task | P0-08 (TDD §11, §28) |
| Date | 2026-12-03 |
| Outcome | **ADR-003 holds** for positioning and nesting; no `popover="manual"` fallback is needed for submenus. **One TDD change:** re-showing the toast region above a modal paints it on top but leaves it inert (no clicks, no focus), so toasts with actions would be unusable. While a modal is open, the toast region moves into that modal. TDD §11 and §20 updated; carried into P1-24 (`ui-dialog`) and P1-25 (`ui-toast`). |

## Question

TDD §11 assumes three platform behaviours: CSS anchor positioning works when anchor and panel share a shadow root (with every instance reusing `--ui-anchor`); `popover="auto"` panels nest across shadow roots, so a submenu keeps its parent open; and a toast region that re-shows itself after a modal opens sits above the modal.

## Setup

[`scripts/s4-overlays.mjs`](scripts/s4-overlays.mjs) builds small test elements on the real `UiElement` and `OverlayController` (`@heliumui/core/overlay`, built package) with the TDD §11 panel CSS, and checks geometry, popover state and hit testing with real mouse and keyboard input (Playwright). Paint order is read from screenshot pixels, because hit testing skips inert content. Run in **Chromium 158.0.8127.36** in this container:

```sh
pnpm turbo run build --filter=@heliumui/ui...
PW_CHROMIUM_PATH=/path/to/chromium node docs/spikes/scripts/s4-overlays.mjs
```

## Results (Chromium 158)

### Anchor positioning

| Check | Result |
| --- | --- |
| `supportsAnchorPositioning()` (no fallback loaded) | true |
| Anchor wrapper and panel in one shadow root, `position-area: block-end span-inline-end` | panel 4 px (the margin) below the anchor, inline-start aligned |
| A second instance reusing `--ui-anchor` | positioned on its own anchor: names are tree-scoped per shadow root |
| `::slotted([slot=trigger]) { anchor-name: --ui-anchor }` instead of a wrapper `<span>` | works the same |
| `position-try-fallbacks: flip-block` near the bottom of the viewport | flips above the anchor |
| A panel in a shadow root naming an `anchor-name` set by a document stylesheet | does **not** resolve (expected: tree-scoped names do not cross into a shadow tree) |

### Nested popovers

| Check | Result |
| --- | --- |
| Child `ui-*` element slotted into the parent's `popover="auto"` panel, each with its panel in its own shadow root | both stay open |
| Click inside the child panel | both stay open |
| Escape | closes the child only, then the parent |
| Outside click | closes both; `OverlayController` syncs `open = false` |
| Submenu panel as a DOM child of the parent panel in one shadow root (TDD §20 menu) | both stay open |
| Two unrelated auto popovers | opening one closes the other (expected) |
| `showPopover({ source })` with a source inside the parent panel | the parent stays open, even with no DOM nesting |

The popover ancestor algorithm follows the flat tree, so slotting is enough. `showPopover({ source })` gives a second way to declare the relationship when DOM nesting is impossible.

### Toast over modal

| Check | Result |
| --- | --- |
| Toast region (`popover="manual"`) shown before `showModal()` | painted under the modal |
| `hidePopover()` + `showPopover()` after the modal opened (TDD §11 plan) | painted **above** the modal |
| ...but a click on the toast's button | **not delivered**: the toast is inert |
| ...and `focus()` on the toast's button | **does not focus**: inert |
| Toast host moved into the modal host's light DOM (slotted into the `<dialog>`), then shown | on top, clickable and focusable |

A modal `<dialog>` makes everything outside its flat-tree subtree inert, top layer or not. Re-showing fixes the paint order only.

## Decisions

1. **Positioning:** keep TDD §11 as written: anchor wrapper (or `::slotted` trigger) and panel in one shadow root, `--ui-anchor` reused per instance. Never rely on anchor names from the document.
2. **Submenus:** keep the TDD §20 plan (submenu panel inside the parent panel, or child elements slotted into it). The `popover="manual"` fallback is not needed. Use `showPopover({ source })` where a panel cannot be nested (support check below).
3. **Toasts over modals (changes TDD §11):** when a modal opens, `ui-dialog` (through `OverlayController`) announces it, and the toast region moves its host into the topmost open modal's light DOM (a dedicated, unstyled slot in `ui-dialog`), re-shows itself and keeps its queue and timers. When that modal closes, the region moves back to `document.body` (or into the next modal down). Moving disconnects the host, so the region must keep its state outside connection callbacks. Owners: P1-24 and P1-25.

## Other engines (not run here)

Only Chromium is installed here. From documented support data at the time of writing (to be confirmed in CI once Firefox and WebKit run): CSS anchor positioning ships in Chrome 125+ and Safari 26; check Firefox's release status when the Firefox runs are set up. Wherever `CSS.supports('anchor-name: --a')` is false, the lazy `position-fallback` path (P0-30) takes over, and the browser tests must cover it in that engine. The Popover API, including nested auto popovers, ships in all three engines (Baseline 2024). `showPopover({ source })` is newer: check support before relying on it, and fall back to DOM nesting. Modal dialog inertness is specified behaviour in all engines, so the toast change applies everywhere. **Left for people/CI:** run the script against Playwright Firefox and WebKit.
