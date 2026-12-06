---
status: accepted
date: 2026-12-06
tag: ui-switch
class: UiSwitch
priority: P0
task: P1-19
size-tier: medium
---

# RFC-0019: `ui-switch`

## Problem and use cases

On/off settings (notifications, dark mode, feature toggles) that usually apply at once. PRD: "On/off with a form value".
TDD §10: form value `value` (default `"on"`) when on, otherwise `null`; restore `"checked"` or `""`. TDD §15: Angular
`UiBooleanValueAccessor` (`checked`, `change`).

Not for: choices confirmed on submit (`ui-checkbox`), more than two states.

## Properties and attributes

Same as `ui-checkbox` without `indeterminate` (RFC-0004): `label`, `hint`, `size`, `checked` (**@model**, property
only), `defaultChecked` (`checked` attribute), `defaultValue` (`value` attribute, default `on`), `value`, `name`,
`disabled`, `required`, `readonly`.

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `input` | The user turns the switch on or off | – (`Event`) | no |
| `change` | The user turns the switch on or off (after `input`) | – (`Event`) | no |

Neither fires when `checked` is set from code. `@model checked change`.

## Slots

`label`, `hint`.

## CSS parts, custom states and custom properties

Parts: `control` (native checkbox with `role="switch"`, drawn as the track), `icon` (the thumb), `label`, `hint`,
`error`. States: `:state(checked)`, `:state(user-invalid)`. Custom properties: `--ui-switch-width`,
`--ui-switch-height`, `--ui-switch-checked-bg`.

## Methods

Inherited from `FormAssociated`; `focus()` via `delegatesFocus`.

## Keyboard map

`switchKeyboard` ([APG switch](https://www.w3.org/WAI/ARIA/apg/patterns/switch/)):

| Key | Action |
| --- | --- |
| Space | Turn the switch on or off |
| Enter | Turn the switch on or off (APG optional; a native checkbox does not, so the component adds it) |

## Accessibility

Single native control: `<input type="checkbox" role="switch">`, its `<label>`, hint and error in one shadow root.
Read-only sets `aria-readonly` and prevents the toggle. The thumb's slide is a `transform` mirrored in RTL through a
`--_dir` custom property set by `:host(:dir(rtl))`; no animation under reduced motion.

## Form association

As `ui-checkbox`: `FormAssociated(UiElement)`, value when on, nothing when off, reset to `defaultChecked`, required
validity mirrored from the native control.

## Size, core modules and SSR

`@size medium`. Core: `FormAssociated`, `HasSlotController`, `focusRing`. SSR-safe.

## Built-in strings and formatting

None. The browser's required message for a checkbox ("Please check this box…") is used for a required switch.

## Alternatives considered

- A `<button role="switch" aria-checked>`: needs its own form value and required handling; the native checkbox brings
  validity and the label click for free.
- Sharing code with `ui-checkbox` through a base class: the shared part is about 40 lines, and a base class would add a
  module both pay for. Kept separate like the TDD's other single controls.

## Open questions

- Decided (autonomous run): Enter toggles (APG optional key).
- Decided: no on/off text inside the track; the state is announced by the role and shown by the thumb and colour.
