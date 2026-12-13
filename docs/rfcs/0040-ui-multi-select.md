---
status: accepted
date: 2026-12-13
tag: ui-multi-select
class: UiMultiSelect
priority: P1
task: P2-16
size-tier: complex
---

# RFC-0040: `ui-multi-select`

## Problem and use cases

PRD: "Chips, search, select all, async" (select all is deferred, see Open questions). Forms need several values from a
list too long for checkboxes: skills, tags, recipients, regions, cost centres, often loaded from a server as the user
types. TDD §20: "Combobox plus chips in the field; as combobox; Backspace removes the last chip; form value is `FormData`
with repeated entries". TDD §10: restore state is a JSON string of values. TDD §15: the Angular `UiMultiValueAccessor`
binds `values` on `change`.

Not for: one value (`ui-combobox`, `ui-select`), a handful of fixed choices that fit on screen (`ui-checkbox-group`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `values` | – | `string[]` | `[]` | – | `@model values change`. The selected values in the order picked. From code: no events; copied and de-duplicated; the getter returns a new array after each change. |
| `defaultValues` | – | `string[]` | `[]` | – | Initial selection; `form.reset()` restores it. Applies until the user or code sets `values`. |
| `name`, `disabled`, `required`, `readonly` | same | | | yes | `FormAssociated`. |
| `label`, `hint` | same | `string` | `''` | yes | Label and help text (plus slots). |
| `placeholder` | `placeholder` | `string` | – | yes | Shown in the text input, also while chips are present. |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | |
| `options` | – | `{ value, label, disabled? }[]` | `[]` | – | As `ui-combobox`; also label the chips of values set from code. |
| `loadOptions` | – | `(query, signal) => Promise<ComboboxOption[]>` | – | – | As `ui-combobox`. |
| `open` | `open` | `boolean` | `false` | yes | From code: no events, no focus move. |

`value`/`defaultValue` inherited from `FormAssociated` are unused (use `values`), as in `ui-checkbox-group`.

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `input` | The user selects or deselects an option, or removes a chip (button or Backspace) | – (`Event`, composed) | no |
| `change` | With `input`, for the same actions | – (`Event`) | no |
| `ui-open` | The user opens the list (typing, arrows, a click on the field) | – | no |
| `ui-close` | The list closes after a user action: `escape`, `trigger`, `blur`, `light-dismiss` | `{ source }` | yes, except `light-dismiss` |

Keystrokes only filter: the inner input's `input` events are stopped. There is no `select` close source, because a pick
keeps the list open.

## Slots

| Slot | Content |
| --- | --- |
| `label` | Rich label content. |
| `hint` | Rich help text. |

## CSS parts, custom states and custom properties

Parts: `label`, `field` (around the chips, the input and the chevron), `control` (the text input), `panel`, `hint`,
`error`. States: `open`, `user-invalid`. Properties: `--ui-multi-select-radius`, `-height`, `-bg`, `-border-color`,
`-panel-max-height`, `-chip-bg`. Chips are not a part (they are drawn like `ui-tag`, rendered by the element's own
template, TDD §13: no nested `ui-tag`).

## Methods

`show()`, `hide()` (no events). `focus()` focuses the text input (not the first chip's remove button, which
`delegatesFocus` alone would pick).

## Keyboard map

`multiSelectKeyboard`: the `ui-combobox` keys, except that Enter toggles the active option and leaves the list open (the
typed text clears and the picked option stays active in the full list), Escape on a closed list clears only the typed
text, and Backspace in an empty field removes the last chip (not on auto-repeat, so holding Backspace to erase text stops
at the first chip). ArrowDown on a closed list opens on the first selected option in list order. ArrowLeft/ArrowRight
move the caret. The list is vertical, so RTL changes no keys.

## Accessibility

APG [combobox with listbox popup](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), with a multi-selectable listbox.
Data-driven composite (TDD §12): the input (`role="combobox"`), the `listbox` (`aria-multiselectable="true"`) and its
`option` rows (`aria-selected`) are in one shadow root, with the chips; no ID reference crosses a shadow boundary. The
input is described by a hidden count ("2 items selected", key `selectedCount`), then the hint and the error. Each chip's
remove button is named "Remove <label>" (key `remove`) and has `tabindex="-1"`: the field is one tab stop, and the
buttons are reachable by pointer and in screen-reader browse mode. Removing a chip announces the new count through
`announce()`. A disabled field's chips carry `aria-disabled="true"`: they are inactive like the disabled native input,
so they have no contrast requirement (WCAG 1.4.3) and use the disabled text colour. Remove buttons are 24 × 24 px.

## Form association

`FormAssociated`: `formValue()` is `FormData` with one entry per value under `name` (nothing without a `name` or a
value); the restore state is the JSON array of values (TDD §10). A `name` set after the first render (React, Next)
refreshes the form value. `required` mirrors a hidden `<input required>` holding `1` while anything is selected; a
missing value reads the translated `selectAtLeastOne` ("Select at least one option."), as in `ui-checkbox-group`,
rather than the browser's message for an input the user does not see. Errors show after the user leaves the field or
tries to submit. Reset restores `defaultValues` and clears typed text, firing nothing.

## Size, core modules and SSR

`complex` (8 kB): 2 kB on top of `ComboboxBase`, which `ui-combobox`'s entry already counts (the multi-select entry
ignores the shared module). No budget changed. Core: as `ui-combobox`, plus `announce()` and the `close` glyph. SSR level
as the other form controls.

`ComboboxBase` changes for this component: `activate()` is protected (was private), the input's `aria-describedby` is
`count hint error` for multi-select lists, and the host click handler focuses the input before ignoring clicks on chips.

## Built-in strings and formatting

Existing keys only: `remove`, `selectedCount`, `selectAtLeastOne`, `loading`, `noResults`. Core localize is at its
1500 B budget. Chips and the panel use logical properties; the panel's insets mirror under `:dir(rtl)`.

## Alternatives considered

- Nesting `ui-tag` for chips: breaks the no-nested-custom-elements rule (TDD §13).
- Chips as tab stops, or arrow keys moving focus between chips (as some design systems do): the field would no longer be
  one tab stop and focus would leave the input, which holds `aria-activedescendant`. See Decisions.
- Light-DOM `ui-option` children (as `ui-select`): `aria-activedescendant` would cross the shadow boundary.

## Decisions

Recorded on implementation (P2-16), choosing the TDD's default where it gave one:

- **The list stays open after a pick**, so several values can be picked in a row; the typed text clears and the picked
  option stays active. Escape, Tab, Alt+ArrowUp or a click outside close it.
- **Arrow keys do not move between chips.** ArrowLeft/ArrowRight move the caret in the text, ArrowUp/ArrowDown move in
  the list. Chips are removed with Backspace (the last one) or their button.
- **Chip remove buttons are not tab stops** (`tabindex="-1"`). The field is one tab stop; pointer users click the
  button, screen-reader users reach it in browse mode, keyboard users use Backspace or Enter on a selected option.
- **The placeholder still shows with chips**, in the text input after them, as a prompt to add more.
- **The inherited string `value` is unused**, as in `ui-checkbox-group`: the model is `values`.
- **axe `scrollable-region-focusable` exception**, inherited from RFC-0037 (accepted by the maintainer): the stories turn
  off that one rule, with the same comment as the combobox stories.

## Open questions

- "Select all" (PRD) is not built: with `loadOptions` it is unclear what "all" means. Add it as a list header option once
  a product case defines it.
- A maximum number of values (`max`) with a validity message would need a new translation key; core localize is at its
  budget.
- Many chips grow the field; a "+3 more" collapse is not built. Revisit after design review.
- The screen-reader pass must confirm the count description, the "Remove <label>" buttons in browse mode and the
  announcement after a removal.
