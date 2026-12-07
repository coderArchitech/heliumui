---
status: accepted
date: 2026-12-06
tag: ui-radio-group
class: UiRadioGroup
priority: P0
task: P1-18
size-tier: medium
---

# RFC-0020: `ui-radio-group` and `ui-radio`

## Problem and use cases

Pick exactly one option from a short, visible list ("Plan: Free, Pro, Team"; "Billing: Monthly, Yearly"), with one
label, one hint, one error and `required` validation for the set. PRD: "Arrow-key navigation, horizontal or vertical".
TDD §10: the form value is the checked radio's value, restore state the same string; TDD §12: a composite with light-DOM
items, roving tabindex (`RovingTabindexController`, TDD §7); TDD §15: Angular `UiSelectValueAccessor` binds `value` on
`change`.

Not for: several options (`ui-checkbox-group`), long lists (select), one on/off setting (`ui-switch`).

## Properties and attributes

`ui-radio-group`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Group label (or the `label` slot). |
| `hint` | `hint` | `string` | `''` | yes | Help text (or the `hint` slot). |
| `orientation` | `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | yes | Stack or wrap in a row. Layout only. |
| `value` (**@model**) | – | `string` | `defaultValue` | no | The checked radio's value; setting it checks that radio. |
| `defaultValue` | `value` | `string` | `''` | no | Initial choice; `form.reset()` restores it. |
| `radios` | – | `UiRadio[]` | – | read-only | The radios in the group, in tree order. |
| `name` | `name` | `string` | `''` | yes | Form field name. |
| `disabled`, `readonly`, `required` | same | `boolean` | `false` | yes | From `FormAssociated`; `disabled` applies to every radio. |

`ui-radio`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Label and accessible name (or the `label` slot). |
| `value` | `value` | `string` | `''` | yes | The group's value when this radio is checked. |
| `disabled` | `disabled` | `boolean` | `false` | yes | The option cannot be picked; arrow keys skip it. |
| `checked` | – | `boolean` | `false` | no | Set by the group from its `value`. |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `input` (group) | The user checks a different radio (click, arrow keys, Space) | – (`Event`, composed) | no |
| `change` (group) | Same | – (`Event`) | no |

`ui-radio` fires no events. Setting `value` from code fires nothing; picking the checked radio again fires nothing.

## Slots

Group: default (the radios, directly or in wrappers), `label`, `hint`. Radio: `label`.

## CSS parts, custom states and custom properties

Group parts `label`, `hint`, `body`, `error`; state `:state(user-invalid)`; `--ui-radio-group-gap`. Radio parts
`control` (circle), `icon` (dot), `label`; state `:state(checked)`; `--ui-radio-size`, `--ui-radio-checked-bg`. While the
group's error shows, each radio has a `data-user-invalid` attribute (danger border on the circle).

## Methods

Group `focus()`: the checked radio if enabled, else the first enabled one (used by `focusFirstInvalid()`). Inherited:
`checkValidity()`, `reportValidity()`, `setCustomValidity()`.

## Keyboard map

`radioGroupKeyboard` ([APG radio group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/)), driven by
`RovingTabindexController` (orientation `both`, wrapping, disabled radios skipped):

| Key | Action |
| --- | --- |
| Tab | Into the group (checked radio, else the first), then out: one tab stop |
| ArrowDown, ArrowRight | Check the next radio (ArrowRight: previous in RTL), wrapping |
| ArrowUp, ArrowLeft | Check the previous radio (ArrowLeft: next in RTL), wrapping |
| Home, End | Check the first, the last radio (not in APG; the controller's keys, kept as a shortcut) |
| Space | Check the focused radio |

Selection follows focus; in a `readonly` group the arrow keys move focus only.

## Accessibility

`<div role="radiogroup" aria-labelledby="label" aria-describedby="hint error">` in the group's shadow root wraps the
label, hint, default slot and error, with `aria-required`, `aria-readonly`, `aria-disabled` and `aria-invalid`. Slotted
radios are its children in the flat tree, so every reference stays inside one shadow root. Each `ui-radio` host has
`role="radio"`, `aria-checked` and `aria-disabled` (unless the author set a role), is the focusable element (tabindex
from the roving controller) and is named from its content (its shadow label). Error in a polite live region.

## Form association

The group is `FormAssociated(UiElement)` (as `ui-checkbox-group`, RFC-0018). `formValue()` is `value`, or `null` while
it is empty (nothing submitted, as with native radios). Restore state is `value`. Reset restores `defaultValue` (the
`value` attribute) and the group re-checks its radios. Validity: a hidden, named `<input type="radio" required>` in the
shadow root, checked while `value` is not empty, is the `validationTarget`, so `valueMissing` comes from the platform;
its message is the translated `selectOne` ("Select an option.") rather than the browser's. Chromium validates `required` only for named
radios; the name is scoped to the shadow root and never submitted.

## Size, core modules and SSR

`@size medium` for the entry (`ui-radio` alone is `simple`). Core: `FormAssociated`, `HasSlotController`,
`RovingTabindexController`. SSR-safe: radios are found with `instanceof UiRadio` (prefixed subclasses work), and radios
not defined yet are re-synced after `customElements.whenDefined()`.

## Built-in strings and formatting

`selectOne` ("Select an option."), the error for a missing choice, from the translation registry (`LocalizeController`,
created once the group is `required`). Arrow keys follow the computed `direction`.

## Alternatives considered

- Role, `aria-checked` and `aria-disabled` through `ElementInternals` (TDD §12 table): correct in the accessibility tree,
  but Playwright's and Testing Library's role queries read attributes only, so neither apps nor our e2e could find the
  radios by role. The radio writes host attributes instead (it keeps `ElementInternals` for `:state(checked)`).
- `radiogroup` role on the group host through `ElementInternals`: needs `ariaLabelledByElements` into the shadow root,
  not supported uniformly (as RFC-0018).
- Each radio's `checked` attribute as the initial choice (native `<input type="radio" checked>`): two sources of truth
  next to the group's `value`. The group's `value` attribute is the one source, as for a select.
- A native `<input type="radio">` in each radio's shadow root: native radios in different shadow roots do not form one
  group, so arrow keys, tab stops and validity would all have to be rebuilt anyway.

## Open questions

- Decided (autonomous run): one directory and one entry, `@heliumui/ui/radio-group`, defines both tags; `/class`
  exports both classes (codegen now picks the module named after the directory).
- Decided: initial choice from the group's `value` attribute only; a radio's `checked` is a property the group sets.
- Decided: Home and End are kept (RovingTabindexController default), although APG lists only the arrow keys.
- Open: a per-radio hint (description) needs a reference from the host into its shadow root; left out until Reference
  Target.
