---
status: accepted
date: 2026-12-07
tag: ui-tooltip
class: UiTooltip
priority: P0
task: P1-22
size-tier: medium
---

# RFC-0023: `ui-tooltip`

## Problem and use cases

A brief hint next to a control: the shortcut of a button, what an icon-only button does, why an action is unavailable.
PRD: "Hover and focus, delay, Escape closes, anchor positioning" (P0). TDD §11: `popover="manual"`, closed by pointer
leave, blur and Escape (document listener while open). TDD §12: never the only accessible name; it adds a description
(Reference Target where supported, otherwise `aria-description` on the trigger). TDD §20: "Manual popover anchored to
the slotted trigger; shows on hover after 500 ms and on keyboard focus; never on touch".

Not for: interactive or rich content (`ui-popover`), information users need to finish a task (visible text or a
field hint), naming an icon-only button (`label` on `ui-icon-button`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `content` | `content` | `string` | `''` | yes | The tooltip text (the default slot takes text with markup). |
| `placement` | `placement` | `'block-start' \| 'block-end' \| 'inline-start' \| 'inline-end'` | `'block-start'` | yes | Preferred side; flips when there is no room. |
| `delay` | `delay` | `number` | `500` | yes | Milliseconds of hover before it shows. Keyboard focus shows it at once. |
| `disabled` | `disabled` | `boolean` | `false` | yes | Never shows; removes the description. |
| `open` | `open` | `boolean` | `false` | yes | Whether it is shown; setting it fires nothing. |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-open` | The tooltip showed after hover or keyboard focus | – | no |
| `ui-close` | It hid: `detail.source` `pointer` (left trigger and tooltip), `blur` (focus left the trigger), `escape` | `OverlayCloseDetail` | yes |

## Slots

| Slot | Content |
| --- | --- |
| (default) | Tooltip text with markup; hidden while `content` is set. No interactive content. |
| `trigger` | The described control (slot name added for `ui-popover`, RFC-0022). |

## CSS parts, custom states and custom properties

Part `panel` (the `tooltip`). State `:state(open)`. Properties `--ui-tooltip-max-width` (`20rem`), `--ui-tooltip-bg`
(`--ui-color-surface-inverse`), `--ui-tooltip-color` (`--ui-color-text-inverse`), `--ui-tooltip-radius`
(`--ui-radius-sm`).

## Methods

`show()`, `hide()`: synchronous, no events.

## Keyboard map

`tooltipKeyboard` ([APG tooltip](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/)). It never takes focus.

| Key | Action |
| --- | --- |
| Tab (onto the trigger) | Shows it at once (keyboard focus, `:focus-visible`); not a key the tooltip handles, so not in the map |
| Escape | Hides it; focus stays on the trigger (document listener while shown, innermost overlay only) |

## Accessibility

Placement (TDD §12): overlay. `<div part="panel" popover="manual" role="tooltip">` in the shadow root, anchored to the
`.anchor` wrapper around the `trigger` slot. Because `aria-describedby` cannot point from the light-DOM trigger into the
shadow root, the text (`content`, else the default slot's text) is mirrored into `aria-description` on the trigger, or
on its `part="control"` element for a trigger that renders its native control in its own shadow root (`ui-button`,
`ui-icon-button`; shared `ariaTarget()` with `ui-popover`). An `aria-description` the author set is kept. Text changes
in the slot are followed with a `MutationObserver` (only while connected). WCAG 1.4.13: dismissible (Escape),
hoverable (the host counts as hovered while the pointer is on the top-layer panel, which is in its shadow tree, plus a
100 ms grace for the gap), persistent (stays while hovered or keyboard-focused). Shown on keyboard focus only
(`:focus-visible`), so a click or tap shows nothing; `pointerType === 'touch'` never starts the hover timer. Focus is
never moved by the tooltip (`OverlayController` `returnFocus: false`).

## Form association

Not a form control.

## Size, core modules and SSR

`@size medium` (1.57 of 4 kB). Core: `OverlayController` (own entry) with a new `returnFocus` option (off for the
tooltip: closing on `focusout`, while focus is briefly on `<body>`, would otherwise pull focus back to the trigger;
overlay 1.57 of 2 kB). `ariaTarget()` is imported from `../popover/aria-target.js` and budgeted in `ui-popover`. No
base-runtime change. SSR level: import-safe and server-renderable; the description is written on the client.

## Built-in strings and formatting

None. `placement` values are logical. The panel is placed with physical `anchor()` insets chosen per direction with
`:host(:dir(rtl))` rules, so `dir="rtl"` mirrors it. `position-area` is not used: logical areas follow the top layer's
containing block (always left to right), and under RTL Firefox places panels at the viewport's left edge even with
physical areas. Assumes a horizontal writing mode.

## Alternatives considered

- `aria-describedby` from the trigger to the panel: crosses the shadow boundary.
- `ElementInternals.ariaDescribedByElements` on the trigger: the trigger is not ours, and element reflection does not
  point from outer to inner trees.
- The trigger as the default slot and the text only in `content`: rich text (shortcuts with `<kbd>`) needs a slot; the
  `trigger` slot matches `ui-popover`.
- A `for="id"` reference: anchor names are tree-scoped, so the anchor must be in the tooltip's shadow root (TDD §11).

## Open questions

- Decided (autonomous run): the hide grace period is fixed at 100 ms (no property); `delay` applies only to hover.
- Decided: Tab is documented, not in `tooltipKeyboard`: the tooltip reacts to focus, not to a key, and the keyboard-map
  test helper needs focus inside the element before each key.
- Decided: `ui-close` is cancelable for every source (all are `requestClose()` on a manual popover).
- Open: no arrow (as RFC-0022). No `hide-delay` or `trigger="click"` modes; no touch long-press.
- Open: `aria-description` support varies across screen readers (NVDA and VoiceOver pass needed); Reference Target
  will replace the mirrored text.
