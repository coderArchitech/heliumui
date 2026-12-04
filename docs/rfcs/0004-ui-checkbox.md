---
status: accepted
date: 2026-12-04
tag: ui-checkbox
class: UiCheckbox
priority: P0
task: P0-45
size-tier: medium
---

# RFC-0004: `ui-checkbox`

Backfill RFC: `ui-checkbox` shipped in P0-45 before RFCs were files (ADR-0014). This RFC records the API **as
implemented** (`packages/components/src/checkbox/checkbox.ts`, `@status beta`, `@since 0.1.0`). Decisions and TDD
deviations are in [docs/contributing/reference-components.md](../contributing/reference-components.md).

## Problem and use cases

A single on/off choice in forms and settings (accept terms, enable a feature), and a mixed state for "select all" rows.

Not for: an immediate on/off setting (`ui-switch`), one of several options (`ui-radio-group`), a group with shared
validation (`ui-checkbox-group`, P1-17).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Visible label (or the `label` slot). |
| `hint` | `hint` | `string` | `''` | yes | Help text under the label (or the `hint` slot). |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | Control size. |
| `checked` (**@model**) | – | `boolean` | `false` | no | Whether the box is checked. Setting it from code fires no events. |
| `defaultChecked` | `checked` | `boolean` | `false` | no | Initial state; `form.reset()` restores it. |
| `indeterminate` | `indeterminate` | `boolean` | `false` | yes | Mixed state; the user's next toggle clears it. |
| `defaultValue` | `value` | `string` | `'on'` | no | Value submitted when checked. |
| `value` | – | `string` | `defaultValue` | no | Current value (follows `defaultValue` until set), submitted under `name` when checked. |
| `name` | `name` | `string` | `''` | yes | Form field name. |
| `disabled` | `disabled` | `boolean` | `false` | yes | Disables the control (also from a disabled `<fieldset>`). |
| `required` | `required` | `boolean` | `false` | yes | Must be checked to submit. |
| `readonly` | `readonly` | `boolean` | `false` | yes | Cannot be toggled; `aria-readonly`; not validated. |

Inherited from `FormAssociated` (read-only): `form`, `validity`, `validationMessage`, `willValidate`.

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `input` | The user toggles the box | – (`Event`) | no |
| `change` | The user toggles the box (after `input`) | – (`Event`) | no |

Neither fires when `checked` is set from code. `@model checked change`.

## Slots

| Slot | Content |
| --- | --- |
| `label` | Rich label content (`label` attribute for plain text). |
| `hint` | Help text under the label (`hint` attribute for plain text). |

## CSS parts, custom states and custom properties

Parts: `control` (native `<input type="checkbox">`, drawn as the box), `label`, `icon` (check or dash glyph), `hint`
(not rendered when empty), `error` (polite live region).

States: `:state(checked)`, `:state(indeterminate)`, `:state(user-invalid)`.

Custom properties: `--ui-checkbox-size`, `--ui-checkbox-radius`, `--ui-checkbox-checked-bg`.

## Methods

Inherited from `FormAssociated`: `checkValidity()`, `reportValidity()`, `setCustomValidity(message)`; `focus()` via
`delegatesFocus`.

## Keyboard map

`checkboxKeyboard` (APG checkbox pattern, provided by the native control):

| Key | Action |
| --- | --- |
| Space | Toggle the checkbox (clears indeterminate) |

## Accessibility

[APG checkbox](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/). Single native control: the native checkbox, its
`<label>`, hint and error share one shadow root. Mixed state through the native `indeterminate`. Label from the `label`
attribute or slot (dev warning when missing). The whole label row is the click target (at least 24 px high).

## Form association

`FormAssociated(UiElement)`: submits `value` (default `on`) when checked, nothing otherwise; reset restores
`defaultChecked`; restore state `"checked"` or `""`; `required` validity mirrored from the inner checkbox.

## Size, core modules and SSR

`@size medium` (1.67 / 4 kB). Core: `FormAssociated`, `HasSlotController`, glyphs (`check`, `minus`), `focusRing`.
SSR-safe.

## Built-in strings and formatting

None.

## Alternatives considered

Reflecting `checked` (PRD "primitives reflect") was rejected in favour of the native `checked`/`defaultChecked` pair, so
`form.reset()` behaves like a native checkbox. See reference-components.md.

## Open questions

- `@status beta` until the people steps of the Definition of Done are done.
