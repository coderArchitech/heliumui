---
status: accepted
date: 2026-12-04
tag: ui-button
class: UiButton
priority: P0
task: P0-45
size-tier: simple
---

# RFC-0002: `ui-button`

Backfill RFC: `ui-button` shipped in P0-45 before RFCs were files (ADR-0014). This RFC records the API **as
implemented** (`packages/components/src/button/button.ts`, `@status beta`, `@since 0.1.0`) so the RFC index is complete.
Decisions and TDD deviations are in [docs/contributing/reference-components.md](../contributing/reference-components.md).

## Problem and use cases

Actions people take: save, submit or reset a form, open a dialog, and button-styled navigation (`href`). PRD catalogue:
"Primary, secondary, tertiary, danger, ghost; sizes; loading; icon slots; `href` link mode; form submit and reset".

Not for: icon-only actions (`ui-icon-button`, required `label`), inline text links (`ui-link`), toggles (`ui-switch`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `variant` | `variant` | `'primary' \| 'secondary' \| 'tertiary' \| 'danger' \| 'ghost'` | `'secondary'` | yes | Visual weight. One `primary` per view. |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | Control size. |
| `disabled` | `disabled` | `boolean` | `false` | yes | Disables the button. A disabled ancestor `<fieldset>` disables it too. |
| `loading` | `loading` | `boolean` | `false` | yes | Shows a spinner and blocks activation; stays focusable. |
| `type` | `type` | `'button' \| 'submit' \| 'reset'` | `'button'` | yes | What the button does in a form (default differs from native `submit`). |
| `name` | `name` | `string \| undefined` | – | yes | Name submitted with `value` when this button submits its form. |
| `value` | `value` | `string \| undefined` | – | yes | Value submitted under `name`. |
| `href` | `href` | `string \| undefined` | – | yes | Renders a link (`<a>`) instead of a button. |
| `target` | `target` | `'_blank' \| '_self' \| '_parent' \| '_top' \| undefined` | – | yes | Where to open `href`; `_blank` adds `rel="noopener noreferrer"`. |
| `form` | – | `HTMLFormElement \| null` | – | read-only | The button's form owner (`static formAssociated = true`). |

## Events

No custom events. The native `click` bubbles from the host; while `disabled` or `loading` the host stops it
(`preventDefault()` and `stopImmediatePropagation()`).

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `click` (native) | The user activates the button | – | yes (native) |

## Slots

| Slot | Content |
| --- | --- |
| (default) | The button label. |
| `prefix` | Content before the label, usually an icon. |
| `suffix` | Content after the label, for example an icon or a count. |

## CSS parts, custom states and custom properties

Parts: `control` (the native `<button>`, or `<a>` with `href`), `label` (wrapper around the default slot), `prefix` and
`suffix` (wrappers, not rendered when the slot is empty). No custom states.

Custom properties: `--ui-button-radius`, `--ui-button-height`, `--ui-button-padding-inline`, `--ui-button-gap`,
`--ui-button-primary-bg`, `--ui-button-primary-fg`, `--ui-button-danger-bg`, `--ui-button-danger-fg`.

## Methods

`focus()` (inherited; `delegatesFocus` moves focus to the inner control). `click()` from code submits or resets the
form like a native button.

## Keyboard map

`buttonKeyboard` (APG button pattern, provided by the native control):

| Key | Action |
| --- | --- |
| Enter | Activate (or follow the link) |
| Space | Activate (buttons only) |

## Accessibility

[APG button](https://www.w3.org/WAI/ARIA/apg/patterns/button/). Single native control: the `<button>` (or `<a href>`)
lives in the shadow root with `delegatesFocus`. Name from the slotted text. `loading` sets `aria-busy="true"` and
`aria-disabled="true"` and keeps focus. A disabled link renders a disabled button. No ID references.

## Form association

`static formAssociated = true` for `form` and `formDisabledCallback`, but not the `FormAssociated` mixin (no value).
`type="submit"` validates first (`checkValidity()`, then `focusFirstInvalid()`), then submits through a temporary native
submit button that carries `name`/`value` and becomes `SubmitEvent.submitter`. `type="reset"` calls `form.reset()`.

## Size, core modules and SSR

`@size simple` (1.49 / 1.5 kB). Core: `UiElement`, `HasSlotController`, `focusFirstInvalid`, glyphs (`spinner`),
`focusRing`. SSR-safe (full render on the server).

## Built-in strings and formatting

None. No visually hidden "Loading" text (would need `LocalizeController`); apps announce outcomes with `announce()`.

## Alternatives considered

See the S1 spike (Lit vs Stencil) and reference-components.md: decorators and a `spinner` part were dropped for size and
the fixed part vocabulary.

## Open questions

- `@status beta` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs are done.
- No `:active` colours (budget). Can be added without a breaking change.
