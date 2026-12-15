---
status: accepted
date: 2026-12-15
tag: ui-drawer
class: UiDrawer
priority: P1
task: P2-32
size-tier: medium
---

# RFC-0051: `ui-drawer`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

B2B screens open secondary work beside the page: filters for a list, details or editing of a selected row, a mobile
navigation, a share sheet. A centred `ui-dialog` hides the context; a `ui-popover` is anchored to a trigger and too
small. PRD catalogue: "Start, end or bottom; modal and non-modal". TDD §11 fixes the mechanism (modal: `<dialog>` +
`showModal()`, dismissal as the dialog; non-modal: `popover="manual"`, close button and Escape) but no API, so this RFC
is the API source.

Not for: a short confirmation (`ui-dialog`, `confirm()`), content next to a trigger (`ui-popover`), the page frame's
navigation (`ui-app-shell`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `open` | `boolean` | `false` | yes | Open state; setting it fires no event (focus still moves in and back). |
| `label` | `label` | `string` | `''` | yes | Title; names the drawer (or the `label` slot, or the host's `aria-label`). |
| `placement` | `placement` | `'start' \| 'end' \| 'bottom'` | `'end'` | yes | Edge it slides in from; start/end mirrored in RTL. |
| `nonModal` | `non-modal` | `boolean` | `false` | yes | Non-modal: the page stays usable. Read when the drawer opens. |
| `lightDismiss` | `light-dismiss` | `boolean` | `false` | yes | Modal only: a backdrop click closes it. |

## Events

`ui-close` (`OverlayCloseDetail`, `detail.source` `escape`, `close-button`, `backdrop` or `light-dismiss`), cancelable
except `light-dismiss`. No `ui-open`: the app opens the drawer (as `ui-dialog`). Not fired when `open` is set from code.

## Slots

Default (content), `label`, `footer`, and the reserved `live` slot of the modal drawer (toast region and `announce()`
regions move there while it is open, as for `ui-dialog`).

## CSS parts, custom states and custom properties

Parts `panel` (the `<dialog>`, or the `role="dialog"` popover), `header`, `label`, `control` (close button), `body`,
`footer`. State `open`. Custom properties `--ui-drawer-size` (side drawers 24rem; bottom drawer its content height),
`--ui-drawer-padding`, `--ui-drawer-bg`. No radius on side drawers; the bottom sheet rounds its top corners with
`--ui-radius-surface`.

## Methods

`show()`, `hide()`: open and close without events.

## Keyboard map

`drawerKeyboard`: Escape closes (cancelable) and returns focus; Tab moves through the drawer (modal: stays inside, the
page is inert; non-modal: moves on to the page after the last control).

## Accessibility

Overlay placement rule (TDD §12): the native `<dialog>` (modal) or a `role="dialog"` element (non-modal) in the shadow
root, named by the title heading (`aria-labelledby` in the same root) or the host's `aria-label`; development warning
without a title. Focus moves to `[autofocus]`, else the first focusable element in the content, else the panel, and
returns to where it was if focus is still inside on close (a non-modal drawer leaves focus the user moved to the page).
The close button is the localised "Close" (existing key) at 24 × 24 px. Slides in with `transform` only; durations from
motion tokens (zero under reduced motion).

## Form association

None.

## Size, core modules and SSR

The dialog behaviour (open state, `OverlayController`, focus in and back, modal stack and scroll lock, title, close
button, body and footer, their styles) moved from `UiDialog` into an unregistered `DialogBase` in the dialog entry
(`dialog/dialog-base.ts`), the `MenuBase` pattern (TDD §11): `ui-drawer` extends it and renders its own panel, so no
`<ui-dialog>` is nested. `UiDialog`'s API is unchanged. The drawer entry measures 1.07 kB without the base (counted in
`ui-dialog`'s entry, 2.22/4 kB); `@size medium` because a page without `ui-dialog` loads both (about 2.4 kB). Core:
`UiElement`, `HasSlotController`, `OverlayController`, `LocalizeController`, `modal`, icons. SSR: no browser globals at
import; the closed drawer renders nothing visible.

## Built-in strings and formatting

"Close" only (existing core key). No new keys.

## Alternatives considered

- **Nesting `ui-dialog`:** forbidden (no nested custom elements); the base class shares the code instead.
- **Non-modal `<dialog>` with `show()`:** not in the top layer, so it would be clipped or covered by page stacking
  contexts; the TDD's `popover="manual"` keeps it above the page.
- **`modal` boolean defaulting to `true`:** HTML boolean attributes cannot be turned off by markup, so the opt-out is
  `non-modal`.
- **Logical insets:** follow the top layer's containing block (left to right unless the root element is not), so the
  panel is pinned with physical insets mirrored by `:host(:dir(rtl))`, as the anchored overlays.

## Open questions

- Changing `non-modal` while open applies on the next open (the panel element differs); reopening at once would need a
  second update.
- `top` placement and a drag handle for the bottom sheet (touch gestures).
- A `size` attribute (`sm`/`md`/`lg`) like `ui-dialog`, instead of only `--ui-drawer-size`.
- Design: widths, shadow, border, the bottom sheet's corner radius and maximum height.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes (non-modal dialog semantics) and
  Firefox/WebKit runs.
