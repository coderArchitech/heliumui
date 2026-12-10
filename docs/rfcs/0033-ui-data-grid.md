---
status: accepted
date: 2026-12-09
tag: ui-data-grid
class: UiDataGrid
priority: P1
task: P2-01, P2-02, P2-03, P2-04, P2-05
size-tier: grid
---

# RFC-0033: `ui-data-grid`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency. API source: TDD §19. This RFC is updated as the grid's tasks land; the delivery table says what
is in the branch.

## Delivery

| Task | Scope | State |
| --- | --- | --- |
| P2-01 | State model and row pipeline (`data-grid/model/`, Node-tested) | Done |
| P2-02 | Renderer: virtualised rows and columns, sticky header, pinned columns, `cell`/`format`/`renderCell`, `ui-viewport-change` | Done |
| P2-03 | APG grid keyboard, `aria-rowcount`/`aria-colcount`, `ui-row-activate` | Done |
| P2-04 | Sorting (multi-sort) and single or multiple selection, with announcements | Done |
| P2-05 | Filtering: a filter row loaded on demand (text, number and date ranges, set), with announcements | Done |
| P2-06 to P2-10 | Resize, reorder and pinning UI, editing, CSV export, server data source | Later wave |

## Problem and use cases

Admin and B2B screens list thousands to millions of records: orders, users, audit logs, metrics. They need sorting,
filtering, selection and keyboard navigation over data that does not fit in the DOM. `ui-table` (RFC-0031) is a native
table for up to a few hundred rows; above that, or when cells need grid navigation, use `ui-data-grid`.

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | – | `ColumnDef<Row>[]` | `[]` | no | Column definitions (TDD §19): `id`, `header`, `field`/`accessor`, `width`/`minWidth`/`maxWidth`, `pinned`, `sortable`, `filter`, `align`, `format`, `cell`, `renderCell`, plus the model extensions `sortFn`/`filterFn`. |
| `rows` | – | `Row[]` | `[]` | no | The data (client mode). |
| `rowKey` | – | `(row) => string` | `undefined` | no | Key for selection. Default: `row.id`, else one key per row object. |
| `label` | `label` | `string` | `''` | yes | Accessible name (or the `label` slot). |
| `selection` | `selection` | `'none' \| 'single' \| 'multiple'` | `'none'` | yes | Adds a selection column (P2-04). |
| `selected` | – | `string[]` | `[]` | no | Keys of the selected rows (P2-04). |
| `sort` | – | `SortModel` | `[]` | no | `[{ id, direction }]`, first entry is the primary sort (P2-04). |
| `filters` | – | `FilterModel` | `[]` | no | Active column filters, plain serialisable data: `{ id, type: 'text', value, op? }`, `{ id, type: 'number', min?, max? }`, `{ id, type: 'date', from?, to? }`, `{ id, type: 'set', values }`. A row must match all. |

`dataSource`, `features` and the other TDD §19 options arrive with their tasks (P2-06 to P2-10).

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-viewport-change` | The rows in view changed because the grid scrolled | `{ first, last }` | no |
| `ui-sort-change` | The user activated a sortable header (click, Enter, Space; Shift adds a column) | `{ sort, column, direction }` | yes |
| `ui-selection-change` | The user selected or cleared rows (checkbox, Space, select all) | `{ selected }` | yes |
| `ui-filter-change` | The user changed a filter in the filter row | `{ filters, column }` | yes |
| `ui-row-activate` | The user pressed Enter on a data cell or double-clicked a row | `{ row, key, index }` | no |

None fires when the matching property is set from code. Cancelling keeps the current state (the UI is put back).

## Slots

`label`: a visible label that names the grid.

## CSS parts, custom states and custom properties

Parts: `label`, `body` (the scroll container, `role="grid"`), `header` (the sticky header row group).

| Custom property | Default |
| --- | --- |
| `--ui-data-grid-height` | `24rem` |
| `--ui-data-grid-header-bg` | `--ui-color-surface-sunken` |
| `--ui-data-grid-row-selected-bg` | `--ui-color-selection-bg` |
| `--ui-data-grid-row-selected-color` | `--ui-color-selection-fg` |

Row height follows the density token `--ui-row-height` (measured, so density changes apply).

## Methods

`scrollToIndex(index, align = 'nearest')`: scrolls a row (index in the sorted and filtered rows) into view.

## Keyboard map

Exported as `dataGridKeyboard`. [APG grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/): the grid is one
tab stop; one cell (or the control inside it: sort button, selection checkbox) has `tabindex="0"`, starting with the
first header cell.

| Key | Action |
| --- | --- |
| ArrowRight / ArrowLeft | Next / previous cell in the row (swapped in RTL) |
| ArrowDown / ArrowUp | Cell below / above (the header row is row 1) |
| Home / End | First / last cell in the row |
| Ctrl+Home / Ctrl+End | First header cell / last cell of the last row (Cmd on macOS) |
| PageDown / PageUp | Down / up by the rows in view |
| Enter | On a data cell: `ui-row-activate`; on a header: sort; on a filter cell: edit the filter |
| F2 | On a filter cell: edit the filter |
| Escape | While editing a filter: back to the filter cell |
| Space | Toggle the row's selection (on a header: sort) |
| Ctrl+A | Select every row (`multiple`) |

Moving to a row or column outside the view scrolls it clear of the sticky header and pinned columns (computed from cached
sizes; no layout read), renders, then focuses with `preventScroll`. Keys typed into a text field inside a cell stay with
the field. When an update moves the focused cell to another node (slot recycling, or the focused row joining the
window), focus follows it.

## Accessibility

Data-driven composite (TDD §12): every row and cell is rendered in the shadow root from data, so all grid relationships
stay in one tree. `role="grid"` on the scroll container, named by `label` (`aria-label`) or the `label` slot
(`aria-labelledby`); a missing label warns in development. `aria-rowcount`/`aria-colcount` are the full totals, rows
carry `aria-rowindex` and cells `aria-colindex`, so position is announced in the whole data set, not the window. The
focused row stays rendered when it scrolls out of the window and focus follows it.

## Form association

Not a form control.

## Size, core modules and SSR

Tier `grid` (20 kB incremental, TDD §25). Core: `VirtualizerController` (rows), `ResizeController`, `HasSlotController`,
`LocalizeController` and `announce()`. Column virtualisation (above 30 columns) uses the pure
`columnWindow()` in the model. SSR level: Full shell (data are properties).

Rendering, as built (P2-02):

- Rows are recycled by slot (non-keyed): row `i` always renders in slot `i % windowSize`, so scrolling one row re-renders
  one row; each row is placed with its own `translateY`. Cells are `contain: strict`.
- Every row is a CSS grid with the same tracks. Tracks and the sticky offsets of pinned columns come from a constructed
  style sheet written when the layout changes; sizes and transforms are set through the CSSOM on the elements that use
  them (no inherited custom properties on the scroller, which would restyle every cell per scroll step). Both work under a
  strict CSP.
- Scroll positions are read in the scroll event (clean layout); the frame callback reads nothing.
- `renderCell(mount, row)` receives an empty element inside the cell that the framework owns; the cleanup runs when the
  slot shows another row or column, or the grid disconnects.

## Sorting and selection (P2-04)

- Every column sorts unless `sortable: false` (the model's default). The header holds a `<button>` (the cell's focus
  target); click, Enter or Space cycles none → ascending → descending → none (`nextSortModel`), Shift+click adds or cycles
  the column in a multi-sort, whose order shows as a small number. Only the primary column carries `aria-sort` (APG).
- The selection column is pinned at the start. `multiple`: a checkbox per row and "select all" (adds or removes the rows
  in the result, keeping selected rows that are filtered out); `single`: a radio button per row (no `name`, so arrow keys
  stay with the grid). Space on any data cell toggles its row; Ctrl+A selects every row. Rows carry `aria-selected`, the
  grid `aria-multiselectable` in `multiple` mode.
- Both go through cancelable events; on `preventDefault()` the state stays and the controls are put back.
- Announcements through `announce()` (polite): the new primary sort, or "Not sorted"; the selected count.

## Filtering (P2-05)

- TDD §19 feature module: `data-grid/filtering.ts` is imported on demand when a column has `filter`, so grids without
  filters never load it (it is its own chunk in `dist/`). Until it loads there is no filter row.
- The filter row is the second row of the header rowgroup (`aria-rowindex="2"`, counted in `aria-rowcount`); a cell per
  column, empty for columns without `filter`. Controls are native: `text` an `<input type="search">` (contains),
  `number` and `date` two inputs (from, to; inclusive), `set` a `<select>` of the column's distinct values (sorted, at most
  200) plus "All".
- APG "widgets in cells": the filter cell is the grid's tab stop and its controls have `tabindex="-1"`; Enter or F2 (or a
  click) edits the cell, which makes its controls tabbable so Tab moves between the two bounds and the keys stay with the
  control; Escape goes back to the cell, and focus leaving the cell ends editing.
- Each `input` builds the column's filter from its controls (an empty control removes it) and fires a cancelable
  `ui-filter-change`; on `preventDefault()` the filters stay and the controls are put back. The row count is announced
  (polite) once typing pauses for 500 ms.
- Deviation: a `set` filter chosen in the row is one value; several values come from `filters` (shown as one extra
  option). A multi-select set picker would need a popup, which the filter row does not have yet.

## Built-in strings and formatting

New keys in `@heliumui/core/localize`: `sortedAscending(column)`, `sortedDescending(column)`, `sortCleared` (P2-04);
`filterColumn(column)` ("Filter Name"), `filterFrom`, `filterTo`, `filterAll`, `rowCount(count)` (P2-05). Reused:
`selectAllRows`, `selectRow(name)` (the row's first column text), `selectedCount(count)`. Cell text comes from `format`
(the documented fast path).

## Alternatives considered

- **Native `<table>`**: no virtualisation without breaking table layout; that is `ui-table`.
- **`aria-activedescendant`** instead of moving focus: TDD §19 asks for one tabbable cell and the focused row kept
  rendered; moving real focus also works with widgets inside cells.
- **Keyed rows** (`repeat`): creates and destroys rows while scrolling and adds the `repeat` directive to the shared
  runtime; slot recycling keeps the TDD's non-keyed rule and re-renders only the rows that wrapped around.

## Open questions

- **DOM order of rows.** With slot recycling the DOM order of rendered rows is slot order, not visual order (as in AG
  Grid's default). Grid navigation follows focus and `aria-rowindex`, but a screen reader's browse mode reads rows in DOM
  order. Needs the NVDA/VoiceOver pass to confirm it is acceptable, or an option that keeps DOM order.
- **`grid-100k-scroll` in the authoring container**: 40.4 fps average, worst frame 33.4 ms (the 50 ms rule passes; the
  58 fps rule does not). `ui-virtual-list` measures the same 40.4 fps with the same scroll loop there, and a plain
  scrolling `div` 60 fps, so the container's software rendering limits any virtualised re-render. Needs a run on CI
  hardware (R-04 wires it into `nightly.yml`).
- **Pagination** is in the model; the renderer scrolls one page of every row. Composition with `ui-pagination` is a
  later decision.
