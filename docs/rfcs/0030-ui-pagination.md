---
status: accepted
date: 2026-12-09
tag: ui-pagination
class: UiPagination
priority: P0
task: P1-29
size-tier: medium
---

# RFC-0030: `ui-pagination`

## Problem and use cases

Admin tables and lists load items a page at a time. PRD: "Page numbers, page-size select, total count". The app owns
the data and the page; the component shows where you are and asks for another page.

Not for: a few items (show them all), infinite scrolling or very long lists (`ui-virtual-list`), steps (stepper).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `page` | `page` | `number` | `1` | yes | Current page, from 1; shown clamped to the page count, the property keeps its value. |
| `pageSize` | `page-size` | `number` | `10` | yes | Items per page. |
| `total` | `total` | `number` | `0` | yes | Item count. |
| `pageSizes` | – | `number[]` | `[]` | no | Sizes for the page-size select; empty shows none. |
| `label` | `label` | `string` | `''` | yes | Landmark name; defaults to the translated "Pagination". |
| `disabled` | `disabled` | `boolean` | `false` | yes | Disables every control. |
| `pageCount` | – | `number` | – | read-only | `max(1, ceil(total / pageSize))`. |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-change` | A page, previous or next button, or the page-size select | `{ page: number; pageSize: number }` | yes: keeps page and size |

Not fired when properties are set from code, or for the current page.

## Slots

None: the content is generated from the properties.

## CSS parts, custom states and custom properties

Parts `label` (range text), `body` (page list), `field` (page-size label and select), `control` (the native select).
`--ui-pagination-current-bg`.

## Methods

None.

## Keyboard map

Native buttons and select in the tab order; no composite keys (APG has no pagination pattern). No keyboard map is
exported.

## Accessibility

`<nav aria-label>` landmark in the shadow root, a `<ul>` of native buttons. Page buttons are named "Page N" (the name
contains the visible number, WCAG 2.5.3), the current one `aria-current="page"`. Previous and next use `aria-disabled`
at the ends instead of `disabled`, so focus stays on them. Gaps are `aria-hidden`. The page-size `<select>` is inside
its `<label>`. All in one shadow root.

## Form association

Not a form control.

## Size, core modules and SSR

`medium` (4 kB). Core: `LocalizeController`. The page-size select is a native `<select>`, not `ui-select` (no nested
custom elements, TDD §13), so the P1-20 dependency is only on the design. Chevrons drawn inline (base runtime). SSR
level: Full.

## Built-in strings and formatting

New translation keys in `@heliumui/core/localize`: `pagination`, `previousPage`, `nextPage`, `goToPage(page)`,
`itemRange(start, end, total)`; `rowsPerPage` already existed (TDD §17). Numbers are formatted with `Intl.NumberFormat`
for the page language. Chevrons mirror in RTL.

## Alternatives considered

- **`ui-select` for the page size**: a nested custom element in the template, which TDD §13 forbids.
- **Links (`href` per page)**: apps route differently in every framework; `ui-change` lets each one decide. A
  `href-template` could come later.
- **Clamping `page` in the property**: a page set before `total` arrives (async data) would be lost.

## Open questions

- Decided (autonomous run): 7 entries past 7 pages (first, last, current ± 1, two gaps), so buttons do not jump.
- Decided: `ui-change` rather than `change`: not a form control; no `@model`.
- Open: a compact variant (previous / "3 of 25" / next) for narrow screens; first/last buttons.
