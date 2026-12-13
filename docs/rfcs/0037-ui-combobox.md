---
status: accepted
date: 2026-12-10
tag: ui-combobox
class: UiCombobox
priority: P1
task: P2-15
size-tier: complex
---

# RFC-0037: `ui-combobox`

## Problem and use cases

PRD: "Async search, free-text option, virtualised options, match highlighting". Forms need one choice from a list too
long to scan (countries, customers, products, cost centres), often loaded from a server as the user types. `ui-select`
covers short lists of light-DOM `ui-option` children; it cannot virtualise or search a server. TDD §20: an `options`
data property rendered inside the shadow root, optional `loadOptions(query, signal)`, focus stays in the text input with
`aria-activedescendant` by ID in the same shadow root, virtualised past 100 options, 150 ms debounce, `free-text`.
PRD delta D3: only `ui-select` takes `ui-option` children.

Not for: several values (`ui-multi-select`), a handful of fixed choices (`ui-select`, `ui-radio-group`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | – | `string` | `''` | – | `@model value input`. The picked option's value; with `free-text`, the typed text. From code: no events, replaces typed text. |
| `defaultValue` | `value` | `string` | `''` | – | Initial value; `form.reset()` restores it. |
| `name`, `disabled`, `required`, `readonly` | same | | | yes | `FormAssociated`. |
| `label`, `hint` | same | `string` | `''` | yes | Label and help text (plus slots). |
| `placeholder` | `placeholder` | `string` | – | yes | |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | |
| `options` | – | `{ value, label, disabled? }[]` | `[]` | – | Filtered client-side by label (case-insensitive, anywhere). With `loadOptions`: shown until the first load and used to label values set from code. |
| `loadOptions` | – | `(query, signal) => Promise<ComboboxOption[]>` | – | – | Called on open (`''` or the typed text) and 150 ms after the last keystroke; a newer call aborts the older one's `signal`; a rejected call lists nothing and warns in development. |
| `freeText` | `free-text` | `boolean` | `false` | yes | Typed text that matches no option is the value. |
| `open` | `open` | `boolean` | `false` | yes | From code: no events, no focus move. |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `input` | The user picks a different option or clears the field; with `free-text`, each edit of the text | – | no |
| `change` | The user commits a different value: picks, clears, or (`free-text`) Enter or leaving the field | – | no |
| `ui-open` | The user opens the list (typing, arrows, a click on the field) | – | no |
| `ui-close` | The list closes after a user action: `select`, `escape`, `trigger`, `blur`, `light-dismiss` | `{ source }` | yes, except `light-dismiss` |

Without `free-text`, keystrokes only filter: the inner input's `input` events are stopped, so `v-model`/CVA consumers never
see half-typed text.

## Slots

| Slot | Content |
| --- | --- |
| `label` | Rich label content. |
| `hint` | Rich help text. |

## CSS parts, custom states and custom properties

Parts: `label`, `field`, `control` (the text input), `panel` (the popover holding the listbox and the status line), `hint`,
`error`. States: `open`, `user-invalid`. Properties: `--ui-combobox-radius`, `-height`, `-bg`, `-border-color`,
`-panel-max-height`.

## Methods

`show()`, `hide()` (no events), `focus()` (delegated to the input).

## Keyboard map

`comboboxKeyboard`: ArrowDown/ArrowUp open the list (on the selected option, else the first; ArrowUp on the last) and move
the active option, stopping at the ends and skipping disabled options; Alt+ArrowDown opens without activating; Alt+ArrowUp
closes; Enter picks the active option (with `free-text` and none active, commits the text); Escape closes, and on a closed
list clears the field; typing filters and activates the first match (not with `free-text`). Home, End and the other editing
keys stay native. The list is vertical, so RTL changes no keys.

## Accessibility

APG [combobox with listbox popup, list autocomplete](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/). Data-driven
composite (TDD §12): the input (`role="combobox"`, `aria-autocomplete="list"`, `aria-expanded`, `aria-controls`,
`aria-activedescendant`) and the `listbox` with its `option` rows are in the same shadow root; no ID reference crosses a
shadow boundary. The input is named by the `<label>` (also `aria-labelledby`) and described by the hint and the error.
Options carry `aria-selected`, `aria-disabled`, and, once virtualised, `aria-setsize`/`aria-posinset`. The listbox has
`aria-busy` while loading; "Loading" and "No results" are a polite live region below it. The chevron is decorative
(`aria-hidden`); the whole field is the pointer target.

## Form association

`FormAssociated`: the value is a string under `name` (TDD §10 table), restore state the same string. `required` mirrors a
hidden `<input required>` in the shadow root, so the message is the browser's. Errors show after the user leaves the field
or tries to submit. Without `free-text`, leaving with the text erased clears the value; other text gives way to the picked
label.

## Size, core modules and SSR

`complex` (8 kB): 4.7 kB including `ComboboxBase`, which `ui-multi-select` reuses (its entry ignores the shared module).
Core: `FormAssociated`, `HasSlotController`, `LocalizeController`, `OverlayController`, `VirtualizerController` and
`ResizeController` (created only when a list first exceeds 100 options), `check` glyph. The chevron is inline SVG, because
importing `chevronDown` put the 7 kB base runtime over budget. SSR level as the other form controls: the tag and its
attributes render on the server; the shadow root renders on the client.

## Built-in strings and formatting

`loading` (existing) and `noResults` (new key). Labels are app data. The panel's insets mirror under `:dir(rtl)`.

## Alternatives considered

- Light-DOM `ui-option` children (as `ui-select`): `aria-activedescendant` would cross the shadow boundary; rejected by
  TDD §20 and spike S7.
- Roving focus into the list: typing would need focus back in the input after every arrow key.
- `popover="manual"` with own outside-click handling: more code; `auto` gives light dismiss for free.

## Decisions

- **axe `scrollable-region-focusable` exception (accepted by the maintainer).** The open, scrolling list is
  scrolled by moving `aria-activedescendant` from the input, not by focusing it (APG combobox pattern), so axe flags
  it. Making the list focusable would add a tab stop and depart from APG, so the combobox stories (and the
  multi-select's, which share the list) turn off that one rule only. The NVDA/VoiceOver pass must confirm the active
  option is announced and scrolled into view.

## Open questions

- Tab does not pick the active option ("manual selection" for Tab, Enter picks). Revisit after the screen-reader pass.
- A pointer press on the input while the list is open closes it (light dismiss sees the input as outside the popover).
- The `select-open-10k` benchmark (TDD §25) is still written for `ui-select`; point it at `ui-combobox`.
