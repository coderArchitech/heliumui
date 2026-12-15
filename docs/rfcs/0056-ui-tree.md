---
status: accepted
date: 2026-12-15
tag: ui-tree
class: UiTree
priority: P1
task: P2-29
size-tier: medium
---

# RFC-0056: `ui-tree`, `ui-tree-item`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

PRD catalogue: "Expand and collapse, lazy children, single or multi select, APG tree keyboard". File and folder pickers,
category and permission hierarchies, organisation charts, outlines. TDD §20: light-DOM `ui-tree-item` with nested items,
roving focus, typeahead, `*` expands siblings, `ui-load-children` with a promise for lazy branches.

Not for: site navigation (`ui-side-nav`, links in disclosure groups), flat lists (`ui-list`), tabular hierarchies (tree
data in the grid, Phase 3).

## Properties and attributes

`ui-tree`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Accessible name, not shown (the `label` slot shows one). |
| `selection` | `selection` | `'none' \| 'single' \| 'multiple'` | `'none'` | yes | Without selection a row click expands and collapses. |
| `items` | — | `UiTreeItem[]` | — | — | Read-only: every item. |
| `visibleItems` | — | `UiTreeItem[]` | — | — | Read-only: items whose ancestors are expanded. |

`ui-tree-item`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `value` | `string` | `''` | yes | Identifies the item in `ui-selection-change`. |
| `label` | `label` | `string` | `''` | yes | The name (or the `label` slot). |
| `expanded` | `expanded` | `boolean` | `false` | yes | Children shown. |
| `selected` | `selected` | `boolean` | `false` | yes | Selected (selectable trees). |
| `disabled` | `disabled` | `boolean` | `false` | yes | Not selectable, expandable or reachable with the arrow keys. |
| `lazy` | `lazy` | `boolean` | `false` | yes | Has children the app loads on first expand. |
| `loading` | `loading` | `boolean` | `false` | yes | Busy: spinner and `aria-busy`. Set by the item while a lazy load runs; the app may set it too. |
| `items` | — | `UiTreeItem[]` | — | — | Read-only: child items. |
| `text` | — | `string` | — | — | Read-only: the name (`label` or the label slot's text). |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-selection-change` (tree) | Click, Enter or Space selected or cleared an item | `{ selected: string[], item }` | yes |
| `ui-open` (item) | Chevron click, ArrowRight, Enter (no selection), row click (no selection), `*` | `void` | yes |
| `ui-close` (item) | Chevron click, ArrowLeft, Enter/row click (no selection) | `void` | yes |
| `ui-load-children` (item) | First expand of a `lazy` item without children (instead of `ui-open`) | `{ waitUntil(promise) }` | yes: stays collapsed |

Item events bubble and are composed, so plain DOM, Vue and Angular apps listen on the tree (`event.target` is the item).
They are declared on `ui-tree-item` only: re-declaring them on `ui-tree` (for a React `Tree` prop) pushed the Angular
`ui-data-grid` wrapper's marginal size over its 0.3 kB budget through Brotli context (305 B), so React apps pass them to
each `TreeItem`. Nothing fires when properties are set from code.

## Slots

`ui-tree`: default (top-level items), `label`. `ui-tree-item`: default (child items), `label`, `icon`.

## CSS parts, custom states and custom properties

`ui-tree`: parts `label`, `body` (`role="tree"`). `ui-tree-item`: parts `control` (the row), `icon`, `label`, `body`
(`role="group"`); states `expanded`, `selected`; `--ui-tree-indent` (default `--ui-space-5`). Selected rows use
`--ui-color-selection-bg`/`-fg` (Highlight/HighlightText in forced colours).

## Methods

None public. `_toggle()` (item) and `_activate()` (tree) are `@internal`.

## Keyboard map

`treeKeyboard` ([APG tree view](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/)): ArrowDown/ArrowUp (visible
items, no wrap), ArrowRight (expand; on an expanded item, first child), ArrowLeft (collapse; else parent), Home/End,
Enter (select; expand/collapse without selection), Space (select/toggle), `*` (expand siblings), typeahead. ArrowLeft and
ArrowRight swap in RTL.

## Accessibility

Semantics placement: **composite with light-DOM items** (TDD §12). `tree` on a wrapper in the tree's shadow root around
the slot (as `ui-radio-group`), named by `aria-label` or `aria-labelledby` inside that root. Items set `role="treeitem"`,
`aria-level`, `aria-expanded`, `aria-selected`, `aria-disabled` and `aria-busy` as host attributes (role queries read
attributes, RFC-0020); children are slotted into a `group` inside the item's shadow root, so the flat tree nests them. No
ID reference crosses a shadow boundary. Items are named from content: Chromium and Playwright exclude the nested group
from a treeitem's name; an `aria-label` copy of the label failed axe's `label-content-name-mismatch`. Missing names log
development warnings. Focus: `RovingTabindexController` over visible items; collapsing a branch that holds focus moves
focus to the branch.

## Form association

Not a form control.

## Size, core modules and SSR

`@size medium` (both elements in one entry). Core: `UiElement`, `HasSlotController`, `RovingTabindexController` (fixed
here to resolve the innermost item of a key event when items nest), `TypeaheadController`, the `spinner` glyph and
`glyphStyles` (already in the base runtime). The chevron is an inline SVG (core `chevronEnd` would grow the 7 kB base).
SSR: rows and names render on the server; roles, levels and the tab stop apply after hydration.

## Built-in strings and formatting

None; no localize keys.

## Alternatives considered

- **Data-driven tree (`items` with `children`)** rendered in the tree's shadow root with `aria-activedescendant`: needed
  for virtualising huge trees, but TDD §20 chose light-DOM items, which keep item markup (icons, badges) in the app's
  hands. Virtualised trees remain Phase 3 (grid tree data).
- **`ui-load-children` detail with a required promise:** the task asks for an event the app answers by adding children;
  `waitUntil()` is optional and only adds error handling (collapse on rejection).
- **Firing `ui-open` before `ui-load-children`:** two cancelable events for one action; the load event replaces it.

## Open questions

- Range selection (Shift+arrows, Shift+click, Ctrl+A) for `multiple` (APG optional keys).
- Checkbox-style tri-state selection of a branch and its descendants.
- A built-in "Loading" announcement once core localize has room.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
