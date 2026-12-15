---
status: accepted
date: 2026-12-15
tag: ui-breadcrumbs
class: UiBreadcrumbs
priority: P1
task: P2-33
size-tier: simple
---

# RFC-0052: `ui-breadcrumbs`, `ui-breadcrumb-item`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Deep B2B hierarchies (customer → account → invoice; settings → section → page) need a trail back up. PRD catalogue:
"Collapses middle items, marks the current page". TDD §8 names it without an API and §18 lists it as Full SSR, so this
RFC is the API source.

Not for: steps of a process (`ui-stepper`), the application's main navigation (`ui-side-nav`), tabs within a page.

## Properties and attributes

`ui-breadcrumbs`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Name of the navigation landmark ("Breadcrumb"). Development warning without it (or `aria-label`). |
| `maxItems` | `max-items` | `number` | `0` | yes | Most items shown; a longer trail shows the first item, a button and the last `max-items - 1` items (at least 2 shown). `0` shows all. |
| `expandLabel` | `expand-label` | `string` | `''` | yes | Name of the collapsed-items button; defaults to the collapsed items' names joined with commas. |

`ui-breadcrumb-item`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `href` | `href` | `string` | – | yes | The page's URL; without it the item is text. |

## Events

None. Following a link is native navigation; showing collapsed items is local UI with no app state.

## Slots

`ui-breadcrumbs`: default (the items). `ui-breadcrumb-item`: default (the page name).

## CSS parts, custom states and custom properties

`ui-breadcrumbs`: part `body` (the `role="list"` wrapper), `--ui-breadcrumbs-gap`. `ui-breadcrumb-item`: parts `control`
(the `<a>`, or `<span>` without `href`) and `icon` (the separator, hidden on the first item); state `current`;
`--ui-breadcrumb-item-max-width` (16rem, then an ellipsis; inherits, so it can be set on the trail).

## Methods

None public. `UiBreadcrumbItem._sync()` is `@internal` (the trail tells each item whether it is current and whether it
renders the collapsed-items button).

## Keyboard map

`breadcrumbsKeyboard`: Tab through links and the collapsed-items button; Enter follows a link; Enter/Space on the button
shows every item and moves focus to the first one it revealed (the button disappears).

## Accessibility

APG breadcrumb: `<nav aria-label>` in the trail's shadow root around a `role="list"` wrapper; items are `role="listitem"`
host attributes (light-DOM composite, as `ui-radio`). The last item is the current page: `aria-current="page"` on its link
or text. Separators are a decorative `/` (`aria-hidden`; a direction-neutral character, so nothing to mirror in RTL). The
collapsed-items button is a native button (at least 24 × 24 px) showing "…" (`aria-hidden`), named by `expand-label` or
the hidden pages' names, so no translation key is needed.

## Form association

None.

## Size, core modules and SSR

`@size simple`: 1.44/1.5 kB for both elements. Core: `UiElement` only. SSR: links,
separators and the landmark render on the server; the list roles, the current-page mark and collapsing are applied
after hydration (host attributes and item state), so a server-rendered collapsed trail shows every item until then.

## Built-in strings and formatting

None ("…" is a glyph). No new keys.

## Alternatives considered

- **Plain `<a>` children:** an `<ol>` cannot wrap slotted children in `<li>` without moving them into named slots or
  manual slot assignment (not server-renderable); an item element renders its own link, separator and current mark.
- **Collapsed-items button in the trail's shadow root:** it would sit before or after the slot, so its tab order would
  not match its place after the first item; the first item renders it instead.
- **A per-instance stylesheet for hiding items** (as `ui-avatar-group`): the trail sets `hidden` on the items it
  collapses and clears it again, as `ui-tabs` does for panels; items the app hid itself are left alone.

## Open questions

- A built-in "Show all" name once localize has room; today it is `expand-label` or the hidden pages' names.
- A tooltip or `title` for names cut off at `--ui-breadcrumb-item-max-width`.
- Collapsing by available width instead of a fixed count.
- Design: the separator. A chevron (core `chevronEnd`) would put the 7 kB base runtime at 6.999 kB and an inline SVG
  chevron the entry over 1.5 kB (1.59 kB), so the separator is a `/` character; a chevron needs a budget decision.
- Design: current-page weight, link colour.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes (list through the slot,
  `aria-current`) and Firefox/WebKit runs.
