---
status: accepted
date: 2026-12-07
tag: ui-popover
class: UiPopover
priority: P0
task: P1-21
size-tier: medium
---

# RFC-0022: `ui-popover`

## Problem and use cases

Rich, non-modal content that belongs to one button: filters over a table, details about a row, a short form ("Rename"),
a share link. PRD: "Popover API, placement, light dismiss, arrow" (P0). TDD §11: `popover="auto"` panel in the top layer
with native light dismiss, anchor and panel in one shadow root, the light-DOM trigger slotted into an anchor wrapper,
`OverlayController` for open state, focus return and `ui-open`/`ui-close`.

Not for: a plain-text hint on hover or focus (`ui-tooltip`), a list of actions (`ui-menu`), a task that needs the
user's full attention or blocks the page (`ui-dialog`), choosing a value (`ui-select`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `open` | `boolean` | `false` | yes | Whether the panel is open; setting it opens or closes the panel without events or focus moves. |
| `placement` | `placement` | `'block-end' \| 'block-start' \| 'inline-end' \| 'inline-start'` | `'block-end'` | yes | Preferred side of the trigger; flips when there is no room. |
| `label` | `label` | `string` | `''` | yes | Accessible name of the panel, not shown. |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-open` | The user activated the trigger and the panel opened | – | no |
| `ui-close` | A user action closed the panel; `detail.source`: `trigger` (keyboard activation of the trigger while open), `escape` (Escape with focus in the trigger or the panel), `light-dismiss` (a click outside, a pointer press on the trigger while open, or Escape with focus elsewhere) | `OverlayCloseDetail` | yes, except `light-dismiss` |

Setting `open` or calling `show()`, `hide()`, `toggle()` fires nothing.

## Slots

| Slot | Content |
| --- | --- |
| (default) | The panel content. |
| `trigger` | The element that opens and closes the panel, usually a button. **New slot name** (see open questions). |
| `label` | A visible heading at the top of the panel that names it. |

## CSS parts, custom states and custom properties

Parts `panel` (the `dialog` popover) and `label` (the heading; hidden while the slot is empty). State `:state(open)`.
Properties `--ui-popover-max-width` (default `24rem`), `--ui-popover-padding` (`--ui-space-inset-md`),
`--ui-popover-bg` (`--ui-color-surface-overlay`), `--ui-popover-radius` (`--ui-radius-surface`).

## Methods

`show()`, `hide()`, `toggle()`: synchronous (no animation), no events, no focus moves.

## Keyboard map

`popoverKeyboard`. There is no single APG popover pattern; this follows the
[disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) trigger plus a non-modal
[dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) without a focus trap. No arrow keys, so nothing changes
in RTL.

| Key | Action |
| --- | --- |
| Enter, Space (on the trigger) | Open the panel and move focus into it, or close it (`source: 'trigger'`) |
| Escape (focus in the trigger or panel) | Close; focus returns to the trigger (`source: 'escape'`, cancelable) |
| Tab | Moves through the content and on to the page; not trapped |

## Accessibility

Placement (TDD §12): overlay. The panel is `<div part="panel" popover="auto" role="dialog" tabindex="-1">` in the
shadow root, named by `aria-label` (the `label` attribute) or `aria-labelledby="label"` (the `label` slot heading in the
same shadow root). Content is slotted into it. The trigger is in the light DOM, so the popover writes `aria-expanded`
and, unless the author set one, `aria-haspopup="dialog"` on it as attributes (on its `part="control"` element when the
trigger is a `ui-*` button): no ID reference crosses a shadow boundary (there is no `aria-controls`). On a user open, focus moves to the first `[autofocus]` element in the content, else to the
panel; Escape and the trigger return focus to the trigger (`OverlayController`); after a click outside, focus stays
where the user clicked. The trigger is focused before opening, because Safari does not focus clicked buttons. Focus
ring on the panel (`:focus-visible`). A popover without `label` or `label` slot warns in development.

## Form association

Not a form control. Form controls in the content take part in their own form as usual.

## Size, core modules and SSR

`@size medium` (1.55 of 4 kB). Core: `HasSlotController` (base runtime, unchanged at 6.98 kB) and `OverlayController`
(own entry, unchanged). No new core module, glyph or translation. SSR level: import-safe and server-renderable; the
trigger and closed panel render on the server, and the panel opens on the client (TDD §18 "full shell, client content").

## Built-in strings and formatting

None. `placement` values are logical. The panel is placed with physical `anchor()` insets chosen per direction with
`:host(:dir(rtl))` rules, so `dir="rtl"` mirrors it. `position-area` is not used: logical areas follow the top layer's
containing block (always left to right), and under RTL Firefox places panels at the viewport's left edge even with
physical areas. Assumes a horizontal writing mode.

## Alternatives considered

- Trigger referenced by ID (`for="id"`, as some libraries do): an ID reference from the popover to a sibling would
  work in the light DOM, but CSS anchor names are tree-scoped, so the anchor must be in the popover's shadow root
  (TDD §11). A slotted trigger keeps anchor and panel together.
- `popover="manual"` with our own outside-click handling: native light dismiss is free and handles nested popovers.
- No role on the panel: a named `dialog` tells screen-reader users they entered a separate region.

## Open questions

- Decided (autonomous run): the slot name `trigger` is added to the PRD slot vocabulary (TDD §11 already uses it). The
  anchor wrapper is not a part (the TDD sketch calls it `part="anchor"`, which is not in the parts vocabulary).
- Decided: the `label` attribute names the panel without showing it; the `label` slot shows a heading. The other
  labelled components show both, but a popover often has no visible title.
- Decided: Escape with focus inside the popover is a cancelable `ui-close` with `source: 'escape'`: the popover cancels
  the `keydown`, which stops the browser's light dismiss. Escape elsewhere, and outside clicks, stay native
  (`light-dismiss`, not cancelable). A pointer press on the trigger while open is a light dismiss too (the press lands
  outside the panel); keyboard activation of the trigger closes with `source: 'trigger'`.
- Decided: `ui-open` is not cancelable (TDD §11: it fires after opening). The brief asked for "cancelable show/hide
  events"; only closing is cancelable, as `OverlayController` defines.
- Open (PRD delta): no arrow. Pointing an arrow at the trigger needs to know which fallback the browser used
  (`@container anchored(fallback: …)`), which is not Baseline. Revisit with anchored container queries.
- Decided: the trigger's ARIA state goes on the element screen readers focus. For a trigger that renders its native
  control in its own open shadow root (`part="control"`, the library convention: `ui-button`, `ui-icon-button`,
  `ui-link`), that is the control, written after the trigger is defined and rendered; otherwise the trigger itself.
  Writing into another component's shadow root is a stopgap until Reference Target; a trigger that swaps its control
  element (a `ui-button` gaining `href`) loses the attributes until the popover next opens or closes.
- Open: a `close()`-style close button slot (`actions`/`footer`) and `ui-after-open`/`ui-after-close` with enter and
  exit animations (`PresenceController`).
