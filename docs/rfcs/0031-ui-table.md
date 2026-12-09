---
status: accepted
date: 2026-12-09
tag: ui-table
class: UiTable
priority: P0
task: P1-30
size-tier: medium
---

# RFC-0031: `ui-table`

## Problem and use cases

Admin screens list records people read, compare, sort and select for bulk actions (members, invoices, keys). PRD:
"Styled semantic table: sortable headers, row selection, sticky header, density; up to a few hundred rows". Large,
virtualised or editable data is `ui-data-grid` (P2).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | – | `TableColumn[]` | `[]` | no | `id`, `header`, `field`, `value(row)`, `format(value, row)`, `cell(row)`, `sortable`, `align`. |
| `rows` | – | `TableRow[]` | `[]` | no | The data. |
| `rowKey` | – | `(row, index) => string` | `row.id ?? index` | no | Row keys for `selected`. |
| `selected` | – | `string[]` | `[]` | no | Keys of the selected rows. |
| `label` | `label` | `string` | `''` | yes | Accessible name (or the `label` slot as a caption). |
| `selection` | `selection` | `'none' \| 'single' \| 'multiple'` | `'none'` | yes | Row selection controls. |
| `sortColumn` | `sort-column` | `string` | `''` | yes | Column `id` sorted by. |
| `sortDirection` | `sort-direction` | `'ascending' \| 'descending'` | `'ascending'` | yes | Sort order. |
| `manualSort` | `manual-sort` | `boolean` | `false` | yes | The app sorts `rows`; the table only shows the order. |

`TableColumn` follows TDD §19's `ColumnDef` names where they overlap (`id`, `header`, `field`, `format`, `cell`,
`sortable`, `align`), with `value` in place of `accessor`.

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-sort-change` | A sortable header is clicked | `{ column: string; direction }` | yes: keeps the order |
| `ui-selection-change` | A row control or "select all" changes | `{ selected: string[] }` | yes: keeps the selection |

Names match the data grid's (TDD §19). Not fired when properties are set from code.

## Slots

`label`: a visible caption.

## CSS parts, custom states and custom properties

Parts `label` (caption), `body` (scroll container), `header` (header row). `--ui-table-max-height`,
`--ui-table-header-bg`, `--ui-table-row-selected-bg`, `--ui-table-row-selected-color` (paired with the background; defaults to `--ui-color-selection-fg`). Row height is `--ui-row-height` (density tokens).

## Methods

None.

## Keyboard map

Native controls in the tab order (sort buttons, checkboxes, radio buttons); no composite keys. APG's sortable table
example has the same model. No keyboard map is exported.

## Accessibility

Composite with data-driven items (TDD §12): the native `<table>`, headers (`scope="col"`, the first column
`scope="row"`), `aria-sort`, buttons and inputs all live in the shadow root, so nothing references across a boundary.
Selection controls are named "Select {row header}" (`selectRow`); "Select all rows" (`selectAllRows`) is mixed when some
rows are selected. Selected rows are styled (`data-selected` in the shadow root); the checkbox carries the state, since
`aria-selected` is not valid on rows of a `table`.

## Form association

Not a form control.

## Size, core modules and SSR

`medium` (2.27 kB). Core: `HasSlotController`, `LocalizeController`. Text sort with `localeCompare` and `numeric: true`
in the page language. SSR level: Full shell (the rows are a property, set on the client).

## Built-in strings and formatting

New keys `selectAllRows` and `selectRow(name)`. Logical alignment (`start`/`end`) follows the direction.

## Alternatives considered

- **Light-DOM `<table>` slotted in** and enhanced: shadow styles reach only the slotted `<table>` itself, not its cells,
  so styling, sticky headers and generated controls would need global CSS.
- **`aria-selected` on rows** (grid pattern): only valid in `grid`/`treegrid`; a table with checkboxes is the simpler,
  APG-documented pattern.

## Open questions

- Decided (autonomous run): headers are always sticky; the table scrolls inside itself once `--ui-table-max-height` is
  set (sticking to the page would need the scroll container removed, which breaks wide tables).
- Decided: a sort click toggles ascending and descending; there is no "unsorted" step (set `sortColumn` to `''` from
  code).
- Open: an empty-state row, a loading state, and column widths.
