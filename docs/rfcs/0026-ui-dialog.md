---
status: accepted
date: 2026-12-07
tag: ui-dialog
class: UiDialog
priority: P0
task: P1-24
size-tier: medium
---

# RFC-0026: `ui-dialog`

## Problem and use cases

A task or decision that blocks the page until it is done: edit a record, confirm a destructive action, acknowledge an
error. PRD: modal dialog with `confirm()`/`alert()` helpers, scroll lock, cancelable close (P0). TDD §11 "Dialog
specifics": `<dialog>` + `showModal()`, focus rules, Escape as a cancelable `ui-close`, backdrop close only with
`light-dismiss`, counted scroll lock. Spike S4: the toast region must live inside the open modal.

Not for: non-modal content next to a trigger (`ui-popover`), page messages (`ui-alert`), notifications (`ui-toast`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `open` | `boolean` | `false` | yes | Opens with `showModal()` / closes; fires nothing |
| `label` | `label` | `string` | `''` | yes | Title and accessible name |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | Width (24, 32, 48 rem) |
| `lightDismiss` | `light-dismiss` | `boolean` | `false` | yes | A backdrop click closes it (cancelable) |
| `alert` | `alert` | `boolean` | `false` | yes | `role="alertdialog"`, no close button |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-close` | Escape (`escape`), close button (`close-button`), backdrop (`backdrop`), or the browser closed it (`light-dismiss`) | `OverlayCloseDetail` | yes, except `light-dismiss` |

No `ui-open`: a dialog is opened by the app (`open`, `show()`), never by a user action inside the component, and events
fire only on user interaction. No `ui-after-close` yet (see Open questions).

## Slots

| Slot | Content |
| --- | --- |
| (default) | The content |
| `label` | Title with markup |
| `footer` | Actions |
| `live` | Reserved (outside the PRD slot vocabulary): the toast region and `announce()` regions move here while open |

## CSS parts, custom states and custom properties

Parts `panel` (the `<dialog>`), `header`, `label`, `control` (close button), `body`, `footer`. State `:state(open)`.
Properties `--ui-dialog-width`, `--ui-dialog-padding`, `--ui-dialog-bg`, `--ui-dialog-radius`.

## Methods

`show()`, `hide()`: synchronous, no events. Module functions `confirm(options): Promise<boolean>` and
`alert(options): Promise<void>` (exported by the define entry `@heliumui/ui/dialog`, not by the class entry).

## Keyboard map

`dialogKeyboard`: Escape closes (cancelable) and returns focus; Tab moves within the dialog (the page is inert).

## Accessibility

Placement (TDD §12): overlay. Native `<dialog>` in the shadow root with `aria-labelledby` to the title heading in the
same root; content slotted. Focus: `[autofocus]` (anywhere but `live`), else the first focusable light-DOM element in
the default slot (native focusables, and custom elements whose shadow root delegates focus), else the `<dialog>`
(`tabindex="-1"`). Focus return and Escape come from `OverlayController`. Alert dialogs created by `confirm()` focus
Cancel (least destructive, APG).

## Form association

Not a form control. `<form method="dialog">` in the content does not close the dialog (the form's nearest `<dialog>`
is not an ancestor across the shadow boundary); apps close it from their submit handler.

## Size, core modules and SSR

`@size medium` (2.1 of 4 kB; `ui-button`, used by the helpers, is budgeted on its own). Core: `OverlayController`,
`HasSlotController`, `LocalizeController` ("Close"), `close` glyph, and the new `@heliumui/core/modal` (222 B: modal
stack, counted scroll lock on `<html>` with `overflow: hidden` and `scrollbar-gutter: stable`, `onModalChange()`,
`placeInModal()`). `announce()` now places its regions with `placeInModal()`. Base runtime unchanged (6.98/7 kB);
shared runtime 10.16/12 kB. SSR: renders closed on the server.

## Built-in strings and formatting

"Close" (localised). The helpers' button texts default to English "OK"/"Cancel"; pass `confirmLabel`, `cancelLabel` and
`okLabel` for other languages.

## Alternatives considered

- `PresenceController` and `ui-after-close`: left out to keep the shared runtime small; CSS `@starting-style` and
  `allow-discrete` transitions animate without it.
- `closedby="any"`: its light dismiss fires `cancel` too, which the controller reports as `escape`, and it would double
  up with the backdrop click handler; not set.
- Moving the toast region from the toast code alone (no dialog support): the region cannot see dialogs in other shadow
  roots; the dialog registers itself on the modal stack instead.

## Open questions

- Decided (autonomous run): the reserved slot is named `live`; recorded in TDD §11.
- Decided: no `ui-open`; no `PresenceController` / `ui-after-close` in v1.
- Open: helper button texts are not localised by the library (no `ok`/`cancel` terms yet).
- Open: a scrollable body has no tab stop of its own (axe `scrollable-region-focusable`); content with a focusable
  element is fine, Chromium makes scrollers keyboard-focusable anyway. Screen-reader pass pending.
