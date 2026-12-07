---
status: accepted
date: 2026-12-06
tag: ui-checkbox-group
class: UiCheckboxGroup
priority: P0
task: P1-17
size-tier: medium
---

# RFC-0018: `ui-checkbox-group`

## Problem and use cases

Several checkboxes that answer one question ("Notify me by"), with one label, one hint, one error and validation for the
set ("pick at least one"). PRD: "Indeterminate state, group validation". TDD §10: the form value is `FormData` with one
entry per selected value under `name`; restore state is a JSON string of values. TDD §15: Angular
`UiMultiValueAccessor` binds `values` on `change`.

Not for: one yes/no choice (`ui-checkbox`), exactly one option (`ui-radio-group`), long lists (multi-select).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Group label (or the `label` slot). |
| `hint` | `hint` | `string` | `''` | yes | Help text (or the `hint` slot). |
| `orientation` | `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | yes | Stack or wrap in a row. |
| `values` (**@model**) | – | `string[]` | checked children | no | Values of the checked checkboxes; setting it checks exactly those. |
| `checkboxes` | – | `UiCheckbox[]` | – | read-only | The checkboxes in the group. |
| `name` | `name` | `string` | `''` | yes | Submitted once per checked value. |
| `disabled`, `readonly` | same | `boolean` | `false` | yes | Applied to every checkbox; restored only for those the group changed. |
| `required` | `required` | `boolean` | `false` | yes | At least one checkbox must be checked. |

`value`/`defaultValue` from `FormAssociated` are unused (use `values`).

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `input` | The user toggles a checkbox in the group | – (`Event`, composed) | no |
| `change` | The user toggles a checkbox in the group | – (`Event`) | no |

The checkbox's own `input`/`change` reach listeners on the checkbox and stop at the group, so the group is one form
control for frameworks (adapters ignore events whose target is not the element). Setting `values` fires nothing.

## Slots

Default (the checkboxes, directly or in wrappers), `label`, `hint`.

## CSS parts, custom states and custom properties

Parts: `label`, `hint`, `body` (box around the checkboxes), `error`. State: `:state(user-invalid)`. Custom property:
`--ui-checkbox-group-gap`.

## Methods

`focus()` focuses the first checked enabled checkbox, else the first enabled one (used by `focusFirstInvalid()`).
Inherited: `checkValidity()`, `reportValidity()`, `setCustomValidity()`.

## Keyboard map

`checkboxGroupKeyboard`: Tab / Shift+Tab move between checkboxes (each is a tab stop, APG checkbox pattern), Space
toggles. No roving tabindex.

## Accessibility

The group role lives in the shadow root: `<div role="group" aria-labelledby="label" aria-describedby="hint error">`
wraps the label, hint, the default slot and the error. Slotted checkboxes are its children in the flat (accessibility)
tree, so all references stay inside one shadow root (TDD §12). Error in a polite live region.

## Form association

`FormAssociated(UiElement)`. `formValue()` is `FormData` with one entry per checked value under `name` (nothing without
a `name`); `formState()` is the JSON array of values. Reset: the checkboxes reset themselves, and the group also sets
each to its `defaultChecked` in its own `formResetCallback`, because the reset callbacks of the children may run after
the group's. Validity: a hidden `<select multiple required>` with one selected option while anything is checked is the
`validationTarget`, so `valueMissing` comes from the platform with no core change. The message for a missing value is
the translated `selectAtLeastOne` ("Select at least one option."), not the browser's message for the hidden select
("Please select an item in the list."), which names a list the user does not see (changed 2026-12-07, P1-18).

## Size, core modules and SSR

`@size medium`. Core: `FormAssociated`, `HasSlotController`. SSR-safe. Checkboxes are recognised by shape
(form-associated, with `checked` and `indeterminate`), not tag name, so prefixed tags (`defineWithPrefix`) work without
importing `ui-checkbox`.

## Built-in strings and formatting

`selectAtLeastOne` ("Select at least one option.") for a missing value; other validation messages come from the
browser or `setCustomValidity()`.

## Alternatives considered

- Role on the host through `ElementInternals` named by the shadow label: needs `ariaLabelledByElements` from internals
  into the shadow root, which engines do not support uniformly yet.
- The browser's message for the hidden select (first choice; dropped because "Please select an item in the list."
  names a list the user does not see).
- `min`/`max` selection counts: not in the PRD; `setCustomValidity()` covers them.

## Open questions

- Decided (autonomous run): the group stops the checkbox's `input`/`change` and fires its own.
- Decided: checked values of individually disabled checkboxes stay in `values` and in the form value.
- Decided: a checkbox changed from code (`checkbox.checked = …`) does not notify the group; set `values` on the group.
