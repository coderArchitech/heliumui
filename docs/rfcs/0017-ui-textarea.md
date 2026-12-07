---
status: accepted
date: 2026-12-06
tag: ui-textarea
class: UiTextarea
priority: P0
task: P1-16
size-tier: medium
---

# RFC-0017: `ui-textarea`

## Problem and use cases

Free text over several lines in forms (comments, descriptions, reasons for a change), with the same label, hint and
inline validation as `ui-input`. PRD: "Auto-resize, character count".

Not for: a single line (`ui-input`), rich text.

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Visible label (or the `label` slot). |
| `hint` | `hint` | `string` | `''` | yes | Help text (or the `hint` slot). |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | Control size. |
| `placeholder` | `placeholder` | `string` | – | yes | Example text. |
| `rows` | `rows` | `number` | `3` | yes | Visible lines; the minimum height with `resize="auto"`. |
| `resize` | `resize` | `'vertical' \| 'none' \| 'auto'` | `'vertical'` | yes | Drag handle, fixed, or grow with the content. |
| `minlength` | `minlength` | `number` | – | yes | Minimum length (validation). |
| `maxlength` | `maxlength` | `number` | – | yes | Maximum length; shows the character count. |
| `autocomplete` | `autocomplete` | `string` | – | yes | Autofill hint. |
| `value` (**@model**) | – | `string` | `defaultValue` | no | Current value. |
| `defaultValue` | `value` | `string` | `''` | no | Initial value; `form.reset()` restores it. |
| `name`, `disabled`, `required`, `readonly` | same | | | yes | From `FormAssociated`. |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `input` | Each user edit | – (`InputEvent`, composed) | no |
| `change` | The user commits (blur after editing) | – (`Event`) | no |

Neither fires when `value` is set from code. `@model value input`.

## Slots

`label`, `hint`.

## CSS parts, custom states and custom properties

Parts: `label`, `control` (native `<textarea>`), `hint`, `count`, `error`. State: `:state(user-invalid)`. Custom
properties: `--ui-textarea-radius`, `--ui-textarea-bg`, `--ui-textarea-border-color`, `--ui-textarea-max-height`.

## Methods

Inherited from `FormAssociated`: `checkValidity()`, `reportValidity()`, `setCustomValidity()`; `focus()` via
`delegatesFocus`.

## Keyboard map

None beyond native text editing (no exported map). Enter inserts a line break.

## Accessibility

Single native control: `<textarea>`, `<label for>`, hint, count and error in one shadow root; `aria-describedby="hint
count error"`. The count is part of the description, not a live region.

## Form association

`FormAssociated(UiElement)`, string value (TDD §10 table), validity mirrored from the native textarea (`required`,
`minlength`, `maxlength`), reset restores `defaultValue`, restore state is the value.

## Size, core modules and SSR

`@size medium`. Core: `FormAssociated`, `HasSlotController`, `focusRing`, `LocalizeController` (created only with
`maxlength`), `ResizeController` (created only with `resize="auto"`). SSR-safe: the server renders the English count;
auto-sizing runs on the client.

## Built-in strings and formatting

New translation key `characterCount(count, max)` (en: "12 of 200 characters").

## Alternatives considered

- CSS `field-sizing: content` for auto-resize: not in every supported engine yet. The component measures
  `scrollHeight` in `updated()` and on width changes (`ResizeController`, refit in the next animation frame to avoid a
  ResizeObserver loop). It can switch to `field-sizing` once Baseline.
- A live-region count: announcing every keystroke interrupts typing; the count is in the description instead.

## Open questions

- Decided (autonomous run): the count shows whenever `maxlength` is set; there is no separate switch.
- Decided: `count` part. It was not in the TDD §9 part vocabulary (no listed name fits a counter); TDD §9 now lists it. Added to the RFC and
  docs.
- Open: an announcement when the limit is reached (manual screen-reader pass).
