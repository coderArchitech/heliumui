---
status: accepted
date: 2026-12-06
tag: ui-divider
class: UiDivider
priority: P0
task: P1-07
size-tier: simple
---

# RFC-0009: `ui-divider`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Separating sections of a form, card or menu-like list (horizontal), items in a toolbar or a row of actions (vertical),
and alternatives such as "Sign in with SSO — or — with a code" (labelled). PRD catalogue: "Horizontal or vertical,
optional label".

Not for: spacing alone (`ui-stack` gap), separating menu items inside `ui-menu` (it will have its own separator item).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `orientation` | `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | yes | Direction of the line. |
| `label` | `label` | `string \| undefined` | – | yes | Text in the middle of the line; also the separator's name. |

## Events

None.

## Slots

| Slot | Content |
| --- | --- |
| `label` | Rich label content; wins over the `label` attribute. |

No default slot: a divider has no content of its own.

## CSS parts, custom states and custom properties

Part: `label` (hidden without a label). No custom states.

Custom properties: `--ui-divider-color`, `--ui-divider-width`, `--ui-divider-spacing`.

## Methods

None.

## Keyboard map

None: not focusable (a static separator).

## Accessibility

`role="separator"` on a wrapper in the shadow root (like `<hr>`), with `aria-orientation="vertical"` for vertical
dividers. A label is shown in the middle and names the separator through `aria-labelledby` pointing at the label wrapper
in the same shadow root (separator children are presentational, so the label would otherwise not be read). The lines are
CSS borders (`::before`/`::after`), so they are not exposed. Forced colours: `CanvasText` lines. No ID reference crosses a
shadow boundary.

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple`. Core: `UiElement`, `HasSlotController` (both base runtime). SSR: full; on the server the label wrapper
always renders (`HasSlotController.has()` is true there) and the client hides an empty one.

## Built-in strings and formatting

None. Lines use logical borders, so they need no mirroring in RTL.

## Alternatives considered

- Host role through `ElementInternals`: the label would have to name the host from inside its shadow root, which needs an
  ID reference across the boundary.
- A default slot for the label: the API standard pairs the `label` attribute with a `label` slot.
- A slotted `<hr>`: cannot be vertical or labelled.

## Open questions

- No `label-align` (start, center, end); the label is centred. Can be added without a breaking change.
- A purely decorative mode (`role="none"`) for dividers that separate nothing meaningful; for now every divider is a
  separator, like `<hr>`.
- Design: label font (`--ui-font-label-sm`, muted text) and the default spacing (`--ui-space-gap-md`).
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
