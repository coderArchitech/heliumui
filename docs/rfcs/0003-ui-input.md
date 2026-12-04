---
status: accepted
date: 2026-12-04
tag: ui-input
class: UiInput
priority: P0
task: P0-45
size-tier: medium
---

# RFC-0003: `ui-input`

Backfill RFC: `ui-input` shipped in P0-45 before RFCs were files (ADR-0014). This RFC records the API **as
implemented** (`packages/components/src/input/input.ts`, `@status beta`, `@since 0.1.0`). Decisions and TDD deviations
are in [docs/contributing/reference-components.md](../contributing/reference-components.md).

## Problem and use cases

Single-line text entry in forms: names, email, passwords, search, URLs, phone numbers, with a visible label, help text
and inline validation, bound with `v-model`, Angular forms or plain `FormData`.

Not for: multi-line text (`ui-textarea`), numbers (`ui-number-input`), choosing from a list (`ui-select`,
`ui-combobox`), dates (`ui-date-picker`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Visible label (or the `label` slot). |
| `hint` | `hint` | `string` | `''` | yes | Help text under the field (or the `hint` slot). |
| `type` | `type` | `'text' \| 'email' \| 'password' \| 'search' \| 'tel' \| 'url'` | `'text'` | yes | Input type. |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | Control size. |
| `placeholder` | `placeholder` | `string \| undefined` | – | yes | Example value; not a label. |
| `minlength` | `minlength` | `number \| undefined` | – | yes | Minimum length (constraint validation). |
| `maxlength` | `maxlength` | `number \| undefined` | – | yes | Maximum length. |
| `pattern` | `pattern` | `string \| undefined` | – | yes | Regular expression the whole value must match. |
| `autocomplete` | `autocomplete` | `string \| undefined` | – | yes | Autofill hint. |
| `clearable` | `clearable` | `boolean` | `false` | yes | Pointer clear button while there is a value; Escape clears. |
| `value` (**@model**) | – | `string` | `''` | no | Current value. Setting it from code fires no events. |
| `defaultValue` | `value` | `string` | `''` | no | Initial value; `form.reset()` restores it. |
| `name` | `name` | `string` | `''` | yes | Form field name. |
| `disabled` | `disabled` | `boolean` | `false` | yes | Disables the control (also from a disabled `<fieldset>`). |
| `required` | `required` | `boolean` | `false` | yes | A value is required. |
| `readonly` | `readonly` | `boolean` | `false` | yes | Not editable; not validated. |

Inherited from `FormAssociated` (read-only): `form`, `validity`, `validationMessage`, `willValidate`.

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `input` | Each user edit, including clearing | – (`Event`) | no |
| `change` | The user commits a value (blur after editing, or clearing) | – (`Event`) | no |

Neither fires when `value` is set from code. `@model value input`.

## Slots

| Slot | Content |
| --- | --- |
| `label` | Rich label content (`label` attribute for plain text). |
| `hint` | Help text under the field (`hint` attribute for plain text). |
| `prefix` | Content before the text, usually an icon. |
| `suffix` | Content after the text, for example a unit. |

## CSS parts, custom states and custom properties

Parts: `label`, `field` (box around prefix, control and suffix), `control` (native `<input>`), `prefix`, `suffix` (not
rendered when empty), `hint` (not rendered when empty), `error` (polite live region).

States: `:state(user-invalid)`.

Custom properties: `--ui-input-radius`, `--ui-input-height`, `--ui-input-bg`, `--ui-input-border-color`.

## Methods

Inherited from `FormAssociated`: `checkValidity()`, `reportValidity()`, `setCustomValidity(message)`; `focus()` via
`delegatesFocus`.

## Keyboard map

`inputKeyboard` (beyond native text editing):

| Key | Action |
| --- | --- |
| Enter | Submit the form (through its first submit button, if any) |
| Escape | Clear the value when clearable |

## Accessibility

Single native control: `<label>`, `<input>`, hint and error in one shadow root, so `for` and `aria-describedby` resolve
locally. Label from the `label` attribute or slot (dev warning when missing). Error in `part="error"` with
`aria-live="polite"`, shown after blur or a submit attempt; `aria-invalid` set then. Clear button is pointer-only
(`aria-hidden`, `tabindex="-1"`), Escape is the keyboard equivalent.

## Form association

`FormAssociated(UiElement)`: value under `name`, `defaultValue` restored on reset, validity mirrored from the inner
`<input>` (`validationTarget`), `setCustomValidity`, fieldset disabling, state restore. Implicit submission on Enter.

## Size, core modules and SSR

`@size medium` (1.92 / 4 kB). Core: `FormAssociated`, `focusFirstInvalid`, `HasSlotController`, glyphs (`close`),
`focusRing`. SSR-safe.

## Built-in strings and formatting

None (the clear button has no accessible name by design). Validation messages are the browser's, or the custom message.

## Alternatives considered

An exposed, named clear button (needs `LocalizeController`, over the runtime budget); `live()` and `ifDefined()`
directives (shared runtime cost). See reference-components.md.

## Open questions

- PRD catalogue also lists **password reveal** and **character count**; they are not implemented. Adding them is
  additive (new props/parts) and needs its own RFC change.
- `@status beta` until the people steps of the Definition of Done are done.
