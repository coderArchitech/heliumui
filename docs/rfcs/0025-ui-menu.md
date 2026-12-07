---
status: accepted
date: 2026-12-07
tag: ui-menu
class: UiMenu
priority: P0
task: P1-23
size-tier: medium
---

# RFC-0025: `ui-menu`, `ui-menu-item`, `ui-menu-group`

## Problem and use cases

Commands on an object ("Rename", "Duplicate", "Delete"), view options that toggle ("Show grid") or pick one of a set
("Sort by name"), and nested commands ("Share › Email"). PRD: menu with checkable items, groups, submenus and typeahead
(P0). TDD §11: `popover="auto"` with native light dismiss. TDD §20: host and items get roles (`menu`, `menuitem`,
`menuitemcheckbox`, `menuitemradio`); roving tabindex, typeahead, ArrowRight opens a submenu (mirrored in RTL);
submenus nest inside the parent panel. Pattern: [APG menu button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/).

Not for: picking a form value (`ui-select`), navigation landmarks (a menubar is P2), rich content (`ui-popover`).

## Properties and attributes

`ui-menu`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `open` | `boolean` | `false` | yes | Whether the menu is open; setting it fires nothing |
| `placement` | `placement` | `'block-end' \| 'block-start'` | `'block-end'` | yes | Preferred side of the trigger; flips when there is no room |
| `label` | `label` | `string` | `''` | yes | Accessible name; defaults to the trigger's text |
| `items` | – | `UiMenuItem[]` | – | – | Read-only: the first level's items |

`ui-menu-item`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `type` | `type` | `'normal' \| 'checkbox' \| 'radio'` | `'normal'` | yes | Command, toggle, or one of a set |
| `value` | `value` | `string` | `''` | yes | Passed in `ui-select` |
| `checked` | `checked` | `boolean` | `false` | yes | Checkbox and radio items; the menu changes it on activation |
| `disabled` | `disabled` | `boolean` | `false` | yes | Skipped by keys, typeahead and hover |
| `open` | `open` | `boolean` | `false` | yes | Whether its submenu is open (set by the menu) |
| `hasSubmenu`, `text` | – | `boolean`, `string` | – | – | Read-only |

`ui-menu-group`: `label` (heading and `aria-label`).

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-select` | An item (not a submenu item) was activated; checkable items have already changed | `MenuSelectDetail` (`item`, `value`, `checked?`) | yes: keeps the menu open |
| `ui-open` | The menu opened from the trigger (click, Enter, Space, ArrowDown, ArrowUp) | – | no |
| `ui-close` | It closed: `select`, `trigger`, `tab`, `light-dismiss` (Escape, outside click) | `OverlayCloseDetail` | yes, except `light-dismiss` |

Submenus fire no events of their own (their controller's events are stopped at the item).

## Slots

| Element | Slot | Content |
| --- | --- | --- |
| `ui-menu` | (default) | `ui-menu-item`, `ui-menu-group`, `ui-divider` |
| `ui-menu` | `trigger` | The button (as `ui-popover`) |
| `ui-menu-item` | (default), `prefix`, `suffix` | Text, an icon, a shortcut hint |
| `ui-menu-item` | `submenu` | The submenu's items and groups |
| `ui-menu-group` | (default) | Its items |

## CSS parts, custom states and custom properties

`ui-menu`: part `panel`; `:state(open)`; `--ui-menu-panel-max-height` (`20rem`, also used by submenus),
`--ui-menu-min-width` (`10rem`). `ui-menu-item`: parts `icon` (check mark space, checkable items only), `label`,
`panel` (its submenu); `:state(open)`. `ui-menu-group`: part `label`.

## Methods

`ui-menu`: `show()`, `hide()`: synchronous, no events, no focus change.

## Keyboard map

`menuKeyboard` (APG menu button, vertical menu): ArrowDown/Enter/Space on the trigger opens at the first item, ArrowUp
at the last; ArrowDown/ArrowUp wrap, Home/End, typeahead per level; Enter activates and closes (opens a submenu on a
submenu item); Space activates, keeping the menu open for checkable items; ArrowRight opens a submenu and ArrowLeft
closes it (swapped in RTL); Escape closes the innermost level and returns focus; Tab closes the menu and moves on from
the trigger.

## Accessibility

Placement (TDD §12): composite with light-DOM items inside an overlay. The `role="menu"` panel is a `popover="auto"`
in the shadow root with the items slotted into it (the accessibility tree follows the flat tree, as `ui-select`'s
listbox). Items and groups write `role`, `aria-checked`, `aria-disabled`, `aria-haspopup`, `aria-expanded` and
`aria-label` as host attributes (role queries read attributes; as `ui-option`). The trigger's `aria-expanded` and
`aria-haspopup="menu"` go on the trigger or its `part="control"` (`ariaTarget()`, shared with `ui-popover`). No
`aria-controls` or `aria-labelledby` between trigger and menu (they would cross the shadow boundary); the menu is named
by `aria-label` from `label` or the trigger's text. Each submenu is a `role="menu"` popover in its item's shadow root,
anchored to the item host (`:host { anchor-name }`, scoped to that shadow root), named after the item.

## Form association

Not a form control.

## Size, core modules and SSR

`@size medium` (3.42 of 4 kB for the three elements). Core: `OverlayController` (menu, and each submenu item, created
when it first has a submenu), `RovingTabindexController` and `TypeaheadController` (one pair per level, created when the
level is first used; the submenu pair is hosted by the item, so it sees the item's keys first), `HasSlotController`,
`check` glyph. `ariaTarget()` from `../popover/aria-target.js`. No new core code; base runtime unchanged. SSR:
import-safe, renders on the server; roles are written on the client.

## Built-in strings and formatting

None. Panels are placed with two physical `anchor()` insets each, mirrored with `:host(:dir(rtl))`, for the menu
(below or above, aligned with the trigger's inline start) and the submenus (inline end of the item, top aligned), as
`ui-popover` after the Firefox fixes on feat/phase1-wave3: Firefox puts `position-area` panels at the viewport's left
edge under RTL, and logical areas follow the top layer's left-to-right containing block. The submenu chevron is mirrored with `:dir(rtl)`. Horizontal writing modes only.

## Alternatives considered

- A nested `ui-menu` element as the submenu: its panel could not anchor to the item (anchor names are tree-scoped) and
  needs a second trigger concept.
- `aria-activedescendant` from the trigger: crosses the shadow boundary (TDD §20 chooses roving focus).
- One roving controller over all levels: the levels need separate wrap, typeahead and focus return.
- `popover="manual"` submenus: not needed, nested auto popovers keep the parent open (spike S4).

## Open questions

- Decided (autonomous run): the submenu slot is named `submenu`, outside the PRD slot vocabulary, because no existing
  name describes nested items; recorded in TDD §11.
- Decided: Space on a checkbox or radio item keeps the menu open; Enter and a click close it (APG leaves this open).
- Decided: hovering opens a submenu immediately (no delay or pointer-triangle heuristic); the open submenu closes
  when a sibling is hovered.
- Decided: `ui-select` is cancelable (keeps the menu open); `checked` has already changed when it fires.
- Open: no menubar, no `menu-item` `href` (link items), no `aria-keyshortcuts` from `suffix`. Screen-reader pass
  pending.
