---
status: accepted
date: 2026-12-10
tag: ui-number-input
class: UiNumberInput
priority: P1
task: P2-17
size-tier: medium
---

# RFC-0038: `ui-number-input`

## Problem and use cases

PRD: "Min, max, step; locale formatting; stepper buttons". B2B forms are full of quantities, amounts, seats, durations
and discounts. `<input type="number">` does not group digits, parses only the browser's locale (or none), behaves
differently in each engine (wheel, invalid text, `e`), and cannot show a currency or unit format. `ui-input` has no
stepping or range validation.

Not for: digit strings that are not numbers (postcodes, phone and account numbers: `ui-input`), approximate values in a
small range (`ui-slider`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | – | `string` | `''` | – | Plain number string (`1234.5`), `''` when empty or unreadable. From code: no events. |
| `valueAsNumber` | – | `number` | `NaN` | – | `@model valueAsNumber input` (TDD §15 `UiNumberValueAccessor`). Setting `NaN` empties the field. |
| `defaultValue` | `value` | `string` | `''` | – | Initial value; `form.reset()` restores it. |
| `name`, `disabled`, `required`, `readonly` | same | | | yes | `FormAssociated`. |
| `label`, `hint` | same | `string` | `''` | yes | Label and help text (plus slots). |
| `placeholder` | `placeholder` | `string` | – | yes | |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | |
| `min`, `max` | same | `number` | – | yes | Bound the keys and stepper; outside values are invalid (`rangeUnderflow`, `rangeOverflow`). |
| `step` | `step` | `number \| 'any'` | `1` | yes | Counted from `min`, else 0; off-step values are invalid (`stepMismatch`). `any` steps by 1. |
| `formatOptions` | – | `Intl.NumberFormatOptions` | – | – | How the number shows, for example a currency or unit. Fraction digits of the value are never cut. |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `input` | Each edit of the text, step key or stepper click (the inner input's native event for typing) | – | no |
| `change` | The user commits a different value: a step key or stepper click, or Enter or leaving the field after typing | – | no |

## Slots

| Slot | Content |
| --- | --- |
| `label` | Rich label content. |
| `hint` | Rich help text. |
| `prefix` | Before the number, for example a currency symbol. |
| `suffix` | After the number, for example a unit. |

## CSS parts, custom states and custom properties

Parts: `label`, `field`, `control` (the text input), `prefix`, `suffix`, `icon` (the two stepper glyphs), `hint`,
`error`. State `:state(user-invalid)` (and `data-user-invalid`). Custom properties `--ui-number-input-radius`,
`-height`, `-bg`, `-border-color`, as `ui-input`.

## Methods

None beyond the `FormAssociated` API (`checkValidity()`, `reportValidity()`, `setCustomValidity()`) and `focus()`.

## Keyboard map

Exported as `numberInputKeyboard`. Up and down do not depend on the direction.

| Key | Action |
| --- | --- |
| ArrowUp / ArrowDown | Increase / decrease by one step |
| PageUp / PageDown | Increase / decrease by ten steps |
| Home / End | Set `min` / `max`, when set (otherwise the caret moves) |
| Enter | Show the typed number formatted, then submit the form (implicit submission, as `ui-input`) |

## Accessibility

APG [spinbutton](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/). Single native control (TDD §12): a text
`<input role="spinbutton">` in the shadow root, labelled by its `<label>` (also `aria-labelledby`, same root),
described by the hint and the error live region, with `aria-valuenow`, `aria-valuetext` (formatted), `aria-valuemin`,
`aria-valuemax`. The stepper buttons are `tabindex="-1"` (the keys do the same, as the APG example), named "Increase" and
"Decrease", `aria-controls` the input, disabled at the bounds, and keep focus where it is. `delegatesFocus`. No ID
reference leaves the shadow root.

## Form association

`FormAssociated(UiElement)`. Form value and restore state: the value string (TDD §10). Validity mirrors a hidden
`<input type="number">` with `min`, `max`, `step` and `required`, so those messages are the browser's (the date pickers'
approach); text that is not a number sets a translated custom error on it (`invalidNumber`), and the typed text stays
for correction. Errors show after blur or a submit attempt.

## Size, core modules and SSR

`medium` (3 kB of 4). `FormAssociated`, `HasSlotController`, `LocalizeController` (new `parseNumber()`, see below).
Stepper glyphs are inline SVG, not `@heliumui/core/icons`, to keep the base runtime under 7 kB. SSR: server-rendered in the Next and Nuxt playgrounds and hydrated (`e2e/ssr.spec.ts`). Cross-framework e2e:
`/scenarios/order-form`.

## Built-in strings and formatting

New keys `increment` ("Increase"), `decrement` ("Decrease"), `invalidNumber` ("Enter a number."). Display through
`LocalizeController#number()` with `formatOptions` and enough fraction digits for the value; typed text read by the new
`LocalizeController#parseNumber(text, options)`: the language's digits (or Latin digits), decimal separator and minus
sign; group separators, spaces, bidi marks and the currency/unit/literal characters of `options` are skipped; `.` or
`,` that is not the group separator counts as the decimal separator. Up/down keys are not mirrored in RTL; the stepper
buttons sit at the inline end.

## Alternatives considered

- Native `<input type="number">` inside: no grouping, no locale parsing in most engines, no currency/unit, typed text
  lost on invalid input in some engines. Kept only as the hidden validity source.
- `value` as a number: the TDD §10 table makes the form value a string, and the existing `@model` families key on a
  property; `valueAsNumber` gives frameworks the number.
- Updating `value` only on commit (as the date pickers): rejected, because `input` per edit is what native number inputs
  and the Angular `UiNumberValueAccessor` (`input`) expect. Text that does not read as a number empties the value, as
  native `badInput` does.

## Open questions

- Press-and-hold auto-repeat on the stepper buttons and wheel stepping are not built (pointer users can type or press
  repeatedly). Add on request.
- `formatOptions.style: 'percent'` is not supported (the value would need scaling by 100); use a `%` suffix.
- Frameworks that set attribute strings as properties (Vue) get `min`, `max` and `step` converted to numbers.
- A value set from code equal to the current value keeps typed text (frameworks re-set the bound value on each render);
  a different value replaces it.
