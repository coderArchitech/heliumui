---
status: accepted
date: 2026-12-07
tag: ui-select
class: UiSelect
priority: P0
task: P1-20
size-tier: medium
---

# RFC-0021: `ui-select`, `ui-option` and `ui-option-group`

## Problem and use cases

Pick one value from a list that is too long to show as radios ("Country", "Time zone", "Assignee", "Rows per page"),
with a label, hint, placeholder, inline validation and form association. PRD: "Single select, typeahead, option groups,
placeholder" (P0, medium budget ≤ 4 kB). TDD §20: light-DOM `ui-option` children slotted into a shadow listbox panel; APG
select-only combobox with focus moving into the open list (roving) and back to the button on close; typeahead on the
closed button changes the value directly. TDD §11: the list is a `popover="auto"` panel in the top layer, placed with CSS
anchor positioning; TDD §10: string form value; TDD §15: Angular `UiSelectValueAccessor` (`value` on `change`).

Not for: a handful of always-visible choices (`ui-radio-group`), searching or free text (`ui-combobox`), several values
(`ui-multi-select`), actions (`ui-menu`).

## Properties and attributes

`ui-select`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Label and accessible name (or the `label` slot). |
| `hint` | `hint` | `string` | `''` | yes | Help text (or the `hint` slot). |
| `placeholder` | `placeholder` | `string` | – | yes | Shown while no option is selected. |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | Control size. |
| `open` | `open` | `boolean` | `false` | yes | Whether the list is open; setting it opens or closes the list without events or focus moves. |
| `value` (**@model**) | – | `string` | `defaultValue` | no | The selected option's value. |
| `defaultValue` | `value` | `string` | `''` | no | Initial value; `form.reset()` restores it. |
| `options` | – | `UiOption[]` | – | read-only | The options, in tree order, grouped ones included. |
| `name`, `disabled`, `readonly`, `required` | same | – | – | yes | From `FormAssociated`. A read-only select does not open. |

`ui-option`: `value` (reflects; the select's value when chosen), `label` (reflects; the text shown in the button and
matched by typeahead, default the option's text content), `disabled` (reflects), `selected` (property, set by the select),
`text` (read-only: `label` or the trimmed text content).

`ui-option-group`: `label` (reflects; the heading and accessible name).

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `input` | The user picks a different option (click, Enter, Space, Tab, Alt+ArrowUp, typeahead on the closed button) | – (`Event`, composed) | no |
| `change` | Same | – (`Event`) | no |
| `ui-open` | The user opened the list | – | no |
| `ui-close` | The list closed after a user action; `detail.source`: `select`, `trigger`, `light-dismiss` | `OverlayCloseDetail` | yes, except `light-dismiss` |

Setting `value` or `open` from code fires nothing. Picking the selected option again closes the list and fires only
`ui-close`. Options and groups fire no events.

## Slots

Select: default (`ui-option` and `ui-option-group`), `label`, `hint`. Option: default (its content; the `label` attribute
is the fallback). Group: default (its options).

## CSS parts, custom states and custom properties

Select parts `label`, `control` (the combobox button), `icon` (chevron), `panel` (listbox popover), `hint`, `error`;
states `:state(open)`, `:state(user-invalid)`; properties `--ui-select-radius`, `--ui-select-height`, `--ui-select-bg`,
`--ui-select-border-color`, `--ui-select-panel-max-height` (default `20rem`). Option parts `icon` (check mark), `label`;
state `:state(selected)`. Group part `label`.

## Methods

Select `show()` and `hide()` (no events, no focus moves; synchronous, no animation). `focus()` reaches the button
(`delegatesFocus`). Inherited: `checkValidity()`, `reportValidity()`, `setCustomValidity()`.

## Keyboard map

`selectKeyboard` ([APG select-only combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/),
with focus in the list as TDD §20 decides). `RovingTabindexController` (vertical, no wrapping, disabled and hidden options
skipped) moves focus in the open list; `TypeaheadController` (`listen: false`) matches typed text on the button and in the
list. The list is vertical, so RTL changes no keys.

| State | Key | Action |
| --- | --- | --- |
| Closed | Enter, Space, ArrowDown, ArrowUp, Alt+ArrowDown | Open; focus the selected option, else the first enabled one |
| Closed | Home, End | Open; focus the first, the last option |
| Closed | Printable characters | Select the next matching option, without opening (fires `input`/`change`) |
| Open | ArrowDown, ArrowUp | Focus the next, previous option (no wrap) |
| Open | Home, End | Focus the first, the last option |
| Open | Printable characters | Focus the next matching option |
| Open | Enter, Space, Alt+ArrowUp | Select the focused option, close, focus returns to the button |
| Open | Tab | Select the focused option, close, focus moves on |
| Open | Escape | Close without changing the value; focus returns to the button (native light dismiss) |

## Accessibility

Placement (TDD §12): the select is a composite with light-DOM items. In the select's shadow root, a native
`<button role="combobox">` carries `aria-labelledby="label"`, `aria-describedby="hint error"`, `aria-haspopup="listbox"`,
`aria-controls="listbox"`, `aria-expanded`, `aria-required`, `aria-readonly` and `aria-invalid`; the
`<div role="listbox" popover="auto" aria-labelledby="label">` panel is in the same shadow root, and the options are slotted
into it, so they are its children in the flat tree. Every ID reference stays inside the select's shadow root. Each
`ui-option` host has `role="option"`, `aria-selected` and `aria-disabled` as attributes (as `ui-radio`, RFC-0020); each
`ui-option-group` host has `role="group"` and `aria-label` from its `label` (its visible heading is `aria-hidden` in its
shadow root). No `aria-activedescendant` (it cannot point from the shadow button to light-DOM options): focus moves to
the options while the list is open (TDD §20). The error is in a polite live region. Focus ring on `:focus-visible` (the
button, and the option row); options are at least 24 px high.

## Form association

`FormAssociated(UiElement)`. `formValue()` is `value` (an empty string is submitted, as a native select with an empty
placeholder option). Reset restores `defaultValue` (the `value` attribute); restore state is `value`. Validity: a
hidden `<select required>` in the shadow root holding one `<option>` with the current value is the `validationTarget`,
so `valueMissing` and its message come from the browser (TDD §10), here the select-specific one ("Please select an item
in the list."). Errors show after the user leaves the select (focus moving between the button and the list does not
count) or tries to submit.

## Size, core modules and SSR

`@size medium` for the one entry, `@heliumui/ui/select`, which defines all three tags (3.5 of 4 kB). Core:
`FormAssociated`, `HasSlotController` (base runtime, unchanged at 6.98 kB) and the shared controllers `OverlayController`,
`RovingTabindexController`, `TypeaheadController` (own entries). The chevron is drawn inline rather than with
`chevronDown` from `@heliumui/core/icons`, which would add a glyph to the full base runtime; the option's check mark
reuses `check`, which the checkbox already brings. SSR level: import-safe and server-renderable; on the server the
button shows the placeholder (light-DOM options are not read there) and the selected text appears on hydration. A
`MutationObserver` (only while connected) re-renders when options are added, removed, relabelled or disabled at any
depth, and options defined after the select are synced after `customElements.whenDefined()`.

## Built-in strings and formatting

None of its own: the validation message is the browser's. Typeahead matches with `toLocaleLowerCase()`.

## Alternatives considered

- `aria-activedescendant` with focus kept on the button (APG's own example): the options are in the light DOM, the
  button in the shadow root, so the ID reference would cross a shadow boundary (TDD §12, §20).
- An `options` data property rendered in the shadow root (as `ui-combobox`): loses light-DOM option markup that
  frameworks render naturally, and rich option content.
- A native `<select>` (with `appearance: base-select`): not yet styleable in every target browser, and its picker cannot
  host slotted light-DOM `ui-option` elements.
- Initial choice from an option's `selected` attribute (native `<option selected>`): two sources of truth next to the
  select's `value` attribute (as RFC-0020 decides for radios).

## Open questions

- Decided (autonomous run): `@size medium` (the PRD's ≤ 4 kB for select and the TDD §25 example), not `complex`; it fits
  with 0.5 kB to spare. Move to `complex` if a later feature (option icons, descriptions) needs it.
- Decided: no option is selected by default (a native select picks the first); the placeholder shows until the user
  chooses. A `value` with no matching option is kept (frameworks may set it before the options render) and shows the
  placeholder.
- Decided: an option without a `value` attribute has the value `''` (a native option falls back to its text).
- Decided: a read-only select does not open; Tab from the open list selects the focused option (APG).
- Open (TDD §20, §25 deviation): the select does not virtualise. Its options are light-DOM children the app renders, so
  `VirtualizerController` (not built yet) cannot window them; lists of thousands belong in `ui-combobox`. The
  `select-open-10k` benchmark should move to the combobox.
- Open: option icons (`prefix` slot) and option descriptions; option and group `label` slots.
