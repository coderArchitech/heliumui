---
status: accepted
date: 2026-12-06
tag: ui-field
class: UiField
priority: P0
task: P1-15
size-tier: medium
---

# RFC-0016: `ui-field`

## Problem and use cases

Forms mix `ui-*` controls with native controls the library does not wrap yet (`<select>`, `<input type="date">`,
range) and third-party widgets. Those need the same label, hint, inline error and required marker as `ui-input`, or the
form looks and reads inconsistently. PRD: "Label, hint, error and required marker for custom controls (built into all
inputs)".

Not for: the `ui-*` form controls (they have it built in), groups of controls (`ui-checkbox-group`, `<fieldset>`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Visible label, given to the control as its accessible name (or the `label` slot). |
| `hint` | `hint` | `string` | `''` | yes | Help text, given to the control as its description (or the `hint` slot). |
| `error` | `error` | `string` | `''` | yes | App error to show now; replaces the control's validation message (or the `error` slot). |
| `required` | `required` | `boolean` | `false` | yes | Shows the required marker. Also shown when the control is `required`. |
| `control` | – | `HTMLElement \| undefined` | – | read-only | The control the field labels. |

## Events

None. The slotted control fires its own events.

## Slots

| Slot | Content |
| --- | --- |
| (default) | One control, or a wrapper around one native control. |
| `label` | Rich label content. |
| `hint` | Rich help text. |
| `error` | Rich error content, shown while the slot has content. |

## CSS parts, custom states and custom properties

Parts: `label`, `hint` (not rendered when empty), `error` (polite live region). State: `:state(user-invalid)` while an
error shows. Custom property: `--ui-field-gap` (default `--ui-space-1`).

## Methods

`focus()` focuses the control.

## Keyboard map

None beyond the control's own.

## Accessibility

The control is in light DOM and the label in the field's shadow root, so neither `for` nor `aria-labelledby` can link
them (TDD §12: no ID reference crosses a shadow boundary; element reflection may not point into a shadow root either).
The field writes the texts onto the control as strings: `aria-label` (label), `aria-description` (hint and error),
`aria-invalid`. It writes only attributes the author did not set, removes them when they no longer apply or the control
changes, and skips `aria-label` when the control has `aria-labelledby`. Clicking the label focuses the control. The
error part is `aria-live="polite"`; the required marker is `aria-hidden`.

## Form association

Not a form control. The field listens for the control's `invalid` (capture; cancelled so the native bubble does not
show), `focusout` (leaving the field), `input`/`change` (re-check) and the form's `reset` (hide the error again). The
validation message comes from the control's `validationMessage` (TDD §10: messages come from the browser).

## Size, core modules and SSR

`@size medium`. Core: `HasSlotController`. SSR-safe; the ARIA wiring runs on the client after the first `slotchange`.

## Built-in strings and formatting

None.

## Alternatives considered

- `ariaLabelledByElements` from the control to the shadow label: not allowed, the target is not in a shadow-including
  ancestor of the control. Reference Target would allow it; when it ships the string mirroring can be replaced.
- Rendering the label in light DOM: components do not create light DOM (TDD §8).
- `role="group"` named by the label on the host: groups the control but does not name it, so axe fails a native
  `<select>` without a name.

## Open questions

- Decided (autonomous run): `required` on the field is the visual marker only; validation stays on the control.
- Decided: `aria-description` for hint and error. It is ARIA 1.3; older screen readers ignore it and read the name only.
- Decided: the field does not mark `ui-*` controls specially; the docs tell authors not to wrap them.
