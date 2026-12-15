---
status: accepted
date: 2026-12-15
tag: ui-grid
class: UiGrid
priority: P1
task: P2-19
size-tier: simple
---

# RFC-0049: `ui-grid`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Dashboards, card lists, settings pages and form sections lay out items in columns that adapt to the space they get: four
stat cards on a wide screen, two in a side panel, one on a phone. PRD catalogue: "Responsive columns, token gaps". The
TDD names it in §8 without an API; this RFC is the API source.

Not for: one-dimensional rows or columns (`ui-stack`), tabular data (`ui-table`, `ui-data-grid`, which have grid
semantics; `ui-grid` has none), page regions (`ui-app-shell`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `columns` | `number` (1–12) | unset | yes | Most columns. Unset: as many as fit. |
| `gap` | `gap` | `'none' \| 'sm' \| 'md' \| 'lg'` | `'md'` | yes | Row and column gap from `--ui-space-gap-*`. |
| `align` | `align` | `'start' \| 'center' \| 'end' \| 'stretch'` | `'stretch'` | yes | `align-items` of the children. |

## Events

None.

## Slots

Default: the children; each is a grid item. A child spans columns with `grid-column: span N` in its own style.

## CSS parts, custom states and custom properties

No parts or states (the host is the grid). Custom properties: `--ui-grid-min-column-width` (default `16rem`; the
narrowest a column may get before the grid drops one; `0px` keeps `columns` at any width) and `--ui-grid-gap`
(overrides `gap`).

## Methods

None.

## Keyboard map

None; the children keep their own tab order (DOM order, which the grid never changes).

## Accessibility

No role: a layout container only. Visual order equals DOM order (no `order`, no dense packing), so reading and focus
order match what people see. Mirrors in RTL (columns start at the inline start).

## Form association

None.

## Size, core modules and SSR

`@size simple` (0.6/1.5 kB). Core: `UiElement` only. Pure CSS: responsiveness comes from the grid's own width
(`repeat(auto-fill, minmax(max(min(100%, min-width), (100% - (N - 1) * gap) / N), 1fr))`), not from media or container
queries or JavaScript, so it renders correctly before hydration and in server-rendered pages. `columns` 1–12 map to
attribute selectors; other values warn in development and show one column.

## Built-in strings and formatting

None.

## Alternatives considered

- **Breakpoint attributes (`columns-md="2"`, …):** ties the grid to viewport breakpoints; a grid in a side panel needs
  its own width, which the min-width formula uses.
- **Container queries on an inner element:** needs an extra wrapper and `container-type`, which changes the host's
  sizing; the formula does the same with one rule.
- **A `min-column-width` attribute:** would need a per-instance stylesheet (not applied before hydration); a custom
  property works in server-rendered CSS.
- **`auto-fit`:** stretches a short last row's items across empty tracks; `auto-fill` keeps columns aligned across
  rows and grids.

## Open questions

- CSS classes for the grid in `@heliumui/ui/styles/layout.css`, as for `ui-stack`.
- Separate row and column gaps.
- A span helper for children (`span` attribute on a wrapper) instead of inline `grid-column`.
- Design: the 16rem default minimum.
- `@status experimental` until design and accessibility sign-off and Firefox/WebKit runs.
