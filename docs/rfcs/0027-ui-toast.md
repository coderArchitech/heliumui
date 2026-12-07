---
status: accepted
date: 2026-12-07
tag: ui-toast
class: UiToast
priority: P0
task: P1-25
size-tier: medium
---

# RFC-0027: `ui-toast`, `ui-toast-region` and `toast()`

## Problem and use cases

Short, temporary notifications that do not interrupt: "Message sent", "File deleted (Undo)", "Connection lost". PRD:
toast with a `toast()` API, queue and stacking, auto-dismiss that pauses on hover and focus, live region (P0). TDD §11:
toast region in the top layer (`popover="manual"`); spike S4: while a modal is open the region must live inside it, or
its toasts are inert.

Not for: messages that must stay in the page (`ui-alert`), decisions that block the page (`ui-dialog`, `confirm()`).

## Properties and attributes

`ui-toast`

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `variant` | `variant` | `'info' \| 'success' \| 'warning' \| 'danger'` | `'info'` | yes | Stripe colour; `warning`/`danger` announced assertively |
| `label` | `label` | `string` | `''` | yes | Title |
| `duration` | `duration` | `number` | `5000` | yes | Milliseconds shown before it closes itself; `0` stays. Ignored with actions |

`ui-toast-region`: `label` (`'Notifications'`, the region's name) and `max` (`3`, toasts shown at once).

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-close` (toast) | Close button (`close-button`), its time ran out (`timeout`), an action from `toast()` (`action`) | `ToastCloseDetail` | yes |

`dismiss()` and `toast()`'s `dismiss()` fire nothing. The event stops at `ui-toast-region` (listen on the toast):
inside an open dialog it would otherwise bubble to the dialog's `ui-close` listeners, which would take it for the
dialog closing (found by the e2e scenario). The timeout is not a direct user action; it is reported because
apps need to know a toast went away and may keep it (cancel).

## Slots

Toast: default (message), `label`, `actions`. Region: default (the toasts).

## CSS parts, custom states and custom properties

Toast parts `label`, `message`, `actions`, `control` (close button); state `:state(paused)`; properties
`--ui-toast-width`, `--ui-toast-bg`, `--ui-toast-accent`. Region part `panel`.

## Methods

Toast: `pause()`, `resume()`, `dismiss()`, `requestClose(source)`, `closed: Promise<void>`. Region: `add(toast)`,
`toasts`. Module function `toast(options | message): { element, dismiss(), closed }` from `@heliumui/ui/toast` (the
define entry): text only, one optional `action` (`{ label, onClick }`) rendered as a small `ui-button`.

## Keyboard map

`toastKeyboard`: Enter/Space on the close button. `toastRegionKeyboard`: Alt+T from anywhere moves focus to the region
(then Tab reaches the toasts' buttons); the listener is attached only while there are toasts.

## Accessibility

Placement (TDD §12): the region is a `role="region"` named "Notifications" on the popover panel in the shadow root.
Each toast is announced once, when first connected, through `announce()` (title and message, not the action text):
polite, or assertive for `warning`/`danger`. A live region per toast was not used: content inserted with its live
region is not read reliably. Toasts never take focus. Toasts with actions never close by themselves (WCAG 2.2.1); the
others pause while the pointer is over the region or focus is in it (WCAG 2.2.1, 2.2.2). Close button at least 24 px,
named "Close" (localised).

## Size, core modules and SSR

`@size medium` (2.3 of 4 kB for both elements and the API; `ui-button` budgeted on its own). Core: `announce`,
`HasSlotController`, `LocalizeController`, `close` glyph, `@heliumui/core/modal` (`onModalChange`, `placeInModal`).
Base runtime unchanged (6.98/7 kB). SSR: nothing at import time; toasts are created on the client.

## Alternatives considered

- One popover per toast (TDD §11 table): every toast would have to move and re-show itself on modal changes and the
  stack layout would need anchoring; one panel for the stack is smaller and simpler.
- F6 for the shortcut: browsers use F6 to cycle panes; Alt+T is free in the major browsers and screen readers' browse
  modes pass Alt combinations through.

## Open questions

- Decided (autonomous run): one region panel, `max` 3, Alt+T, `duration` 5000 ms, `timeout` reported in `ui-close`.
- Open: no exit animation (no `PresenceController`, as in `ui-dialog`); toasts fade in only.
- Open: toast position is fixed to the bottom inline-end corner (no `placement`).
- Open: NVDA/JAWS/VoiceOver pass for the announcement and the shortcut; design sign-off.
