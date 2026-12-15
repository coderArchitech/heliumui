---
status: accepted
date: 2026-12-15
tag: ui-side-nav
class: UiSideNav
priority: P1
task: P2-34
size-tier: medium
---

# RFC-0053: `ui-side-nav`, `ui-side-nav-group`, `ui-side-nav-item`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Every B2B application has a vertical main navigation: sections with sub-pages, the current page highlighted, and a
narrow icon rail to save space. PRD catalogue: "Nested groups, collapse to icons, active state". TDD §8 names it without
an API, so this RFC is the API source. It goes in `ui-app-shell`'s `nav` slot (RFC-0050).

Not for: menus of commands (`ui-menu`), tabs within a page (`ui-tabs`), a hierarchy of data the user selects in
(`ui-tree`, P2-29), the path to the current page (`ui-breadcrumbs`).

## Properties and attributes

`ui-side-nav`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Name of the `<nav>` landmark. Without it there is no landmark of its own (inside `ui-app-shell`'s `nav` slot or a `<nav>`); development warning elsewhere. |
| `collapsed` | `collapsed` | `boolean` | `false` | yes | Icon rail: names visually hidden, kept as accessible names and `title` tooltips. |

`ui-side-nav-group`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Group name (or the `label` slot); development warning without one. |
| `expanded` | `expanded` | `boolean` | `false` | yes | Items shown; set it on the group holding the current page. |

`ui-side-nav-item`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `href` | `href` | `string` | – | yes | The page's URL; without it the item is text. |
| `current` | `current` | `boolean` | `false` | yes | The page the user is on (`aria-current="page"`). The app sets it from its route. |

## Events

`ui-side-nav-group`: `ui-open` / `ui-close` (no detail, cancelable) when the user expands or collapses it; not fired when
`expanded` is set from code. Same names and shape as `ui-details` and `ui-app-shell`. Items fire nothing (native links;
routers handle `click`).

## Slots

`ui-side-nav`: default (items and groups). Group: default (items and nested groups), `label`, `icon`. Item: default (the
name), `icon`.

## CSS parts, custom states and custom properties

`ui-side-nav`: part `body` (`role="list"`), `--ui-side-nav-indent` (per nested level; defaults to the icon size plus the
gap, so nested names line up with the group name). Group: parts `control` (the button), `icon`, `label`, `suffix` (the
chevron, turned when expanded), `body` (nested list). Item: parts `control` (`<a>` or `<span>`), `icon`, `label`. State
`rail` on groups and items. The current item uses `--ui-color-selection-bg`/`-fg` (Highlight/HighlightText in forced
colours).

## Methods

None. `_rail` on groups and items is `@internal` (the navigation sets it; items read it from the closest
`ui-side-nav[collapsed]` when they connect).

## Keyboard map

`sideNavKeyboard` (APG disclosure navigation): Tab through links and group buttons (a collapsed group's items are
skipped); Enter follows a link; Enter/Space on a group button shows or hides its items. No arrow keys: the APG
disclosure navigation pattern makes them optional, and a tab stop per link matches page links.

## Accessibility

`<nav aria-label>` (with `label`) around a `role="list"` wrapper; groups and items are `role="listitem"` host attributes
(light-DOM composite, as `ui-radio`). A group is a native `<button aria-expanded aria-controls>` (same shadow root) and a
nested `role="list"`, hidden while collapsed. The current item has `aria-current="page"`. In the rail, names are
visually hidden (still the accessible name) and set as `title`. Controls are at least 32 px high (`--ui-space-8`).

## Form association

None.

## Size, core modules and SSR

`@size medium` (1.84/4 kB for the three elements; three elements with disclosure and rail do not fit 1.5 kB). Core:
`UiElement`, `HasSlotController` (icon and label slots). The chevron is an inline SVG (as `ui-details`), not core's
`chevronDown`, which would add to the 7 kB base runtime (6.98 kB). An unregistered `SideNavEntry` base shares the role,
icon/label rendering and rail state. SSR: links, buttons and the landmark render on the server; list roles and the rail
state of items apply after hydration.

## Built-in strings and formatting

None. No new keys.

## Alternatives considered

- **`role="tree"`:** APG advises against tree semantics for site navigation; links in disclosure lists are what screen
  reader users expect.
- **Groups as `ui-details`/`<details>`:** a native disclosure would give find-in-page, but `<summary>` inside a list
  item exposes less predictable semantics; a button with `aria-expanded` is the APG example.
- **Auto-marking the current item from `location`:** routers differ (hash, base paths, query strings); the app sets
  `current`.

## Open questions

- Rail: flyout of a group's items on hover/focus instead of showing nested icons; a built-in toggle button.
- Auto-expanding the group that holds the `current` item.
- Design: row height, indent, selection colours, the rail width.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
