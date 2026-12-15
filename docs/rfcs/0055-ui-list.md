---
status: accepted
date: 2026-12-15
tag: ui-list
class: UiList
priority: P1
task: P2-28
size-tier: medium
---

# RFC-0055: `ui-list`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

PRD catalogue: "Selectable and actionable items, virtualisable". B2B screens list people to assign, files to open,
recent projects, queue entries: the user moves through them with the keyboard, selects one or several, and activates
one. Lists can be long (thousands of files), so the list must virtualise (TDD §19, §20: "any list over 100 items uses
`VirtualizerController`").

Closest components: `ui-virtual-list` (read-only, no focus inside, no selection), `ui-select`/`ui-combobox` (a form value
in a popup), `ui-checkbox-group` (form value, not virtualised), `ui-table`/`ui-data-grid` (columns).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | — | `ListItem[]` (`{ value, label, description?, disabled? }`) | `[]` | — | The data. |
| `renderItem` | — | `(item, index) => unknown` | — | — | Draws an item's content (text or a Lit template); default label + description. |
| `selection` | `selection` | `'none' \| 'single' \| 'multiple'` | `'none'` | yes | How many items the user may select. |
| `selected` | — | `string[]` | `[]` | — | Values of the selected items. |
| `label` | `label` | `string` | `''` | yes | Accessible name, not shown (the `label` slot shows one). |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-selection-change` | A click, Space, Shift+ArrowUp/Down or Ctrl+A changed the selection | `{ selected: string[] }` | yes (keeps the selection) |
| `ui-item-activate` | Enter, a double click, or a click when `selection` is `none` | `{ item, value, index }` | no |

Not fired when `selected` or `items` are set from code. Names follow `ui-table`/`ui-data-grid` (`ui-selection-change`,
`ui-row-activate`).

## Slots

| Slot | Content |
| --- | --- |
| `label` | A visible label that names the list. |

## CSS parts, custom states and custom properties

Parts `label`, `body` (the `listbox`, the scroll container). Custom properties `--ui-list-max-height` (default `20rem`),
`--ui-list-item-padding` (default `--ui-space-3`). Selected items use `--ui-color-selection-bg`/`-fg`, Highlight in forced
colours.

## Methods

`scrollToIndex(index, 'start' | 'nearest')`.

## Keyboard map

`listKeyboard` (APG listbox): ArrowDown/ArrowUp (no wrap, disabled items skipped), Home/End, Space (select or toggle),
Enter (activate), Shift+ArrowDown/ArrowUp (move and toggle, `multiple`), Ctrl+A (select all or clear, `multiple`),
typeahead on the label. No horizontal keys, so nothing mirrors in RTL.

## Accessibility

[APG listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/). Semantics placement: **data-driven items** (TDD §12):
the `listbox` and its `option`s are rendered in the shadow root from `items`, and the focused list points to the current
option with `aria-activedescendant` in the same tree, so virtualised items need no focus inside them. Options carry
`aria-selected` (only when `selection` is not `none`), `aria-disabled`, and past 100 items `aria-posinset`/`aria-setsize`;
`multiple` sets `aria-multiselectable`. Named by `label` (`aria-label`) or the `label` slot (`aria-labelledby` inside the
shadow root); a missing name logs a development warning. Focus starts on the first selected item, else the first enabled
one. Item content must not be interactive (options are presentational).

## Form association

Not a form control: a list is data display with a selection model, as `ui-table` and `ui-data-grid`. Forms use
`ui-select`, `ui-combobox`, `ui-checkbox-group` or `ui-radio-group`.

## Size, core modules and SSR

`@size medium` (2.7/4 kB). Core: `UiElement`, `HasSlotController`, `ResizeController` (row measurement),
`VirtualizerController` (created lazily past 100 items, as in `ui-combobox`), `TypeaheadController` (generalised in this
change to data items: `T extends object`, default `skip` only for elements) and the `check` glyph (already in the base
runtime). SSR: the label and items render on the server; virtualisation measures after hydration.

## Built-in strings and formatting

None.

## Alternatives considered

- **Light-DOM `ui-list-item` children with roving tabindex** (TDD §12 lists "list" among light-DOM composites): cannot
  be virtualised, since the app would own every item element; the PRD asks for virtualisation, so the data-driven
  placement wins. A light-DOM variant can be added if static lists with rich items need it.
- **`role="list"` for `selection="none"`:** a list with focusable items has no APG pattern; a `listbox` without
  `aria-selected` gives one keyboard model for every mode.
- **Reusing `ComboboxBase`:** it is a form control with a popup; the list shares the same virtualisation and active
  descendant approach without it.

## Open questions

- Range selection with Shift+click and Ctrl+Shift+Home/End (APG optional keys).
- A light-DOM item variant (`ui-list-item`) for static lists with rich content; TDD §12's table names "list" there.
- Items of different heights in a virtual list (needs a variable-size virtualiser).
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
