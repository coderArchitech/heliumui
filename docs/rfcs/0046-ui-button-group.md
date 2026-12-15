---
status: accepted
date: 2026-12-13
tag: ui-button-group
class: UiButtonGroup
priority: P1
task: P2-21
size-tier: simple
---

# RFC-0046: `ui-button-group`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Toolbars, view switchers that act immediately (Day / Week / Month), pagers (Previous / Next) and editor actions show
related buttons as one attached unit. PRD catalogue: "Attached buttons, optional roving focus". The TDD names it in §8
without an API; this RFC is the API source.

Not for: a choice that is a form value (`ui-segmented-control`), a primary action with a menu of alternatives
(`ui-split-button`), spacing unrelated buttons (`ui-stack direction="row"`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Accessible name of the group (not shown). |
| `orientation` | `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | yes | Attach the buttons in a row or a column. |
| `roving` | `roving` | `boolean` | `false` | yes | One tab stop with arrow-key focus (APG toolbar); the role becomes `toolbar`. |
| `buttons` | – | `HTMLElement[]` | – | read-only | The element children, hidden ones left out. |

## Events

None. The buttons are the app's own elements; their `click` events reach the app unchanged.

## Slots

| Slot | Content |
| --- | --- |
| (default) | `ui-button`, `ui-icon-button` or native buttons. A `ui-menu` or `ui-tooltip` wrapping a button works without `roving`. |

## CSS parts, custom states and custom properties

Part `body`: the flex box with the role. Custom property `--ui-button-group-radius` (outer corners, default
`--ui-radius-control`). No custom states.

The group shapes its children only through inherited custom properties, since it cannot reach into their shadow roots:
it sets `--ui-button-radius` and `--ui-icon-button-radius` per position to a four-corner value (outer corners rounded,
inner ones square; physical corner order mirrored with `:dir(rtl)`, as the overlay insets are). Bordered neighbours
overlap by one border width; filled ones (`variant="primary"`, `"danger"`) keep a hairline gap so they do not merge. The
hovered or focused child is raised (`z-index: 1`, local stacking only) so its border and focus ring stay visible. Because
custom properties inherit, a trigger inside a `ui-menu` child is rounded too.

## Methods

None.

## Keyboard map

Without `roving`: none; each button is a tab stop. With `roving` (`buttonGroupKeyboard`, `RovingTabindexController`):
Tab into the group (to the last focused button) and out; ArrowRight/ArrowLeft (horizontal, swapped in RTL) or
ArrowDown/ArrowUp (vertical) move and wrap; Home/End; disabled buttons are skipped. The roving controller is created
when `roving` is first set and its listeners are removed when it is turned off.

## Accessibility

A `role="group"` (`toolbar` with `roving`, plus `aria-orientation`) wrapper in the shadow root around the slot, named by
`aria-label` from `label`; no ID reference crosses a shadow boundary. Each button keeps its own role and name. Icon-only
buttons need their own `label`. With `roving`, the children's hosts get `tabindex` (`-1` on a `delegatesFocus` host
also takes its inner button out of the tab order).

## Form association

Not a form control. Submit and reset buttons inside it keep working.

## Size, core modules and SSR

`@size simple`. Core: `UiElement`, `RovingTabindexController` (only with `roving`). SSR: full; `roving` applies
`tabindex` after hydration.

## Built-in strings and formatting

None; no translation keys.

## Alternatives considered

- **Clip with `overflow: hidden` on a rounded wrapper:** cuts off the focus rings.
- **New per-corner custom properties on `ui-button`:** grows the button for one consumer; a four-value
  `--ui-button-radius` already works.
- **Always `toolbar`:** a toolbar promises arrow keys; without `roving` the buttons are plain tab stops, so `group`.

## Open questions

- A `size` on the group that sizes every child (today each button sets its own).
- Selection state (toggle buttons with `aria-pressed`) belongs to `ui-segmented-control` or a future toggle button.
- Design: hairline gap colour for filled variants, raised-child behaviour.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
