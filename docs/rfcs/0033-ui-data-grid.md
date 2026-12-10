---
status: accepted
date: 2026-12-09
tag: ui-data-grid
class: UiDataGrid
priority: P1
task: P2-01, P2-02, P2-03, P2-04, P2-05, P2-06, P2-07, P2-08, P2-09, P2-10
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
| P2-06 | Column resize: `resizable`, `columnWidths`, drag handle (loaded on demand) and Alt+arrow keys | Done |
| P2-07 | Column reorder and pinning UI: `reorderable`, `columnOrder`, `columnPinning`, header drag, column menu, Alt+Shift+arrow keys | Done |
| P2-08 | Inline editing: `editable` columns, editor loaded on demand, cancelable `ui-cell-edit-commit` | Done |
| P2-09 | CSV export: `exportCsv(options)`, CSV code loaded on the first call, optional download | Done |
| P2-10 | Server data source: `dataSource`, requests for the window plus one view, loading placeholders, `aria-busy` | Done |

## Problem and use cases

Admin and B2B screens list thousands to millions of records: orders, users, audit logs, metrics. They need sorting,
filtering, selection and keyboard navigation over data that does not fit in the DOM. `ui-table` (RFC-0031) is a native
table for up to a few hundred rows; above that, or when cells need grid navigation, use `ui-data-grid`.

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | – | `ColumnDef<Row>[]` | `[]` | no | Column definitions (TDD §19): `id`, `header`, `field`/`accessor`, `width`/`minWidth`/`maxWidth`, `pinned`, `sortable`, `filter`, `align`, `format`, `cell`, `renderCell`, `editable` (P2-08), plus the model extensions `sortFn`/`filterFn`. |
| `rows` | – | `Row[]` | `[]` | no | The data (client mode). |
| `rowKey` | – | `(row) => string` | `undefined` | no | Key for selection. Default: `row.id`, else one key per row object. |
| `label` | `label` | `string` | `''` | yes | Accessible name (or the `label` slot). |
| `selection` | `selection` | `'none' \| 'single' \| 'multiple'` | `'none'` | yes | Adds a selection column (P2-04). |
| `selected` | – | `string[]` | `[]` | no | Keys of the selected rows (P2-04). |
| `sort` | – | `SortModel` | `[]` | no | `[{ id, direction }]`, first entry is the primary sort (P2-04). |
| `filters` | – | `FilterModel` | `[]` | no | Active column filters, plain serialisable data: `{ id, type: 'text', value, op? }`, `{ id, type: 'number', min?, max? }`, `{ id, type: 'date', from?, to? }`, `{ id, type: 'set', values }`. A row must match all. |

| `resizable` | `resizable` | `boolean` | `false` | yes | Adds a resize handle to every header and the Alt+arrow keys (P2-06). |
| `columnWidths` | – | `Record<string, number>` | `{}` | no | Widths set by the user in px, by column id; they win over `width` and are clamped to `minWidth`/`maxWidth` (P2-06). |

| `reorderable` | `reorderable` | `boolean` | `false` | yes | Header drag, Alt+Shift+arrow keys and a column menu to move and pin columns (P2-07). |
| `columnOrder` | – | `string[]` | `[]` | no | Column ids in display order as the user arranged them; ids not listed follow in `columns` order (P2-07). |
| `columnPinning` | – | `Record<string, 'start' \| 'end' \| false>` | `{}` | no | Pinning set by the user; wins over `ColumnDef.pinned` (`false` unpins) (P2-07). |

| `dataSource` | – | `ServerDataSource<Row>` | `undefined` | no | Server mode: rows from `getRows({ start, end, sort, filters, signal })`, which resolves to `{ rows, total }`; `rows` is ignored (P2-10). |

TDD §19's `features: GridFeature[]` is not a property: every feature loads from the property or method that turns it on
(see TDD §19, as built).

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-viewport-change` | The rows in view changed because the grid scrolled | `{ first, last }` | no |
| `ui-sort-change` | The user activated a sortable header (click, Enter, Space; Shift adds a column) | `{ sort, column, direction }` | yes |
| `ui-selection-change` | The user selected or cleared rows (checkbox, Space, select all) | `{ selected }` | yes |
| `ui-filter-change` | The user changed a filter in the filter row | `{ filters, column }` | yes |
| `ui-column-resize` | The user resized a column (end of a drag, or each Alt+arrow press) | `{ column, width, columnWidths }` | yes |
| `ui-cell-edit-commit` | The user committed an edited cell with a changed value (Enter, or focus leaving the editor) | `{ row, key, column, index, value, oldValue }` | yes |
| `ui-column-move` | The user moved or pinned a column (header drag, Alt+Shift+arrow, column menu) | `{ column, columnOrder, columnPinning }` | yes |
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

`exportCsv(options?)`: `Promise<string>`, the data as CSV (P2-09). Options (`DataGridCsvOptions`): `columns`
(`visible` in display order, default, or `all` in definition order), `rows` (`all` rows in the result, default; `page`;
`selected`), `delimiter` (`,`), `header` (`true`), `bom` (`false`), `formatters` (by column id), `useColumnFormat`
(`true`), `formulaGuard` (`true`), `filename` (also download).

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
| Enter | On a data cell: `ui-row-activate`, or edit it when its column is `editable`; while editing a cell: commit; on a header: sort; on a filter cell: edit the filter |
| F2 | On an editable cell or a filter cell: edit it |
| Escape | While editing a cell: cancel; while editing a filter: back to the filter cell |
| Space | Toggle the row's selection (on a header: sort) |
| Ctrl+A | Select every row (`multiple`) |
| Alt+ArrowRight / Alt+ArrowLeft | On a header of a `resizable` grid: widen / narrow the column by 16 px (swapped in RTL) |
| Alt+Shift+ArrowRight / Alt+Shift+ArrowLeft | On a header of a `reorderable` grid: move the column one place right / left within its pinned group (swapped in RTL) |
| Alt+ArrowDown | On a header of a `reorderable` or `resizable` grid: open the column menu |

In the column menu: ArrowDown / ArrowUp next / previous item (wrapping), Home / End first / last item, Enter or Space
runs the item, Escape closes the menu (focus back to the header), Tab closes it and moves on.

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

## Column resize (P2-06)

- TDD §19 feature module: `data-grid/column-resize.ts` is imported when `resizable` is set (its own chunk). It follows one drag;
  the grid keeps the widths, the event and the keyboard.
- Every data header gets an 8 px handle at its inline end (`aria-hidden`, `cursor: col-resize`). A drag captures the
  pointer, so its listeners live only while the button is down; the width follows the pointer (mirrored in RTL) and is
  clamped to the column's `minWidth` (40 px when it has none) and `maxWidth`. `ui-column-resize` fires once, when the
  drag ends; cancelling it puts the width from before the drag back.
- Keyboard equivalent (WCAG 2.5.7): Alt+ArrowRight and Alt+ArrowLeft on a header change the width by 16 px (swapped in
  RTL), each press a cancelable `ui-column-resize`; the width is announced. A press at a bound changes nothing and fires
  nothing.
- `columnWidths` is the model's `GridState.columnWidths`: the user's widths win over `ColumnDef.width`. Setting it from
  code fires nothing.

## Column reorder and pinning (P2-07)

- TDD §19 feature "Column reorder and pinning UI", in two modules imported on demand: `data-grid/column-reorder.ts` (header
  drag, when `reorderable`) and `data-grid/column-menu.ts` (the column menu, when `reorderable` or `resizable`).
- **Drag:** a press on a header becomes a drag after 5 px; the header then captures the pointer, the header under it
  shows the edge the column goes to (`data-drop`), and the release moves the column to that header's place. The click
  the release would cause (a sort) is swallowed; a press without movement still sorts. Columns move within their
  pinned group (start, unpinned, end); header rectangles are read once, when the drag starts.
- **Keyboard:** Alt+Shift+ArrowLeft/ArrowRight on a header moves the column one place within its group (visual
  direction, swapped in RTL); focus stays on the column's header and the new position is announced.
- **Column menu:** each header gets a 24 px menu button (`aria-haspopup="menu"`, not a tab stop; the header's control has
  `aria-keyshortcuts="Alt+ArrowDown"`). One `popover="auto"` panel with `role="menu"` serves every column; the buttons
  are its `popovertarget` (same shadow root), so the browser toggles it and light-dismisses it. Items, by state: Move
  left, Move right (when there is room in the group), Pin to the left, Pin to the right, Unpin; plus Wider and
  Narrower in a `resizable` grid, the single-pointer alternative to the resize drag (WCAG 2.5.7). "Left" and "right" are
  visual and map to `start`/`end` by direction. The panel is placed with CSS anchor positioning, two physical insets per
  direction (below the button, aligned with its inline end), and `@heliumui/core/position-fallback` where anchor
  positioning is missing. Deviation: not `OverlayController`, which drives a host `open` property and `ui-open`/
  `ui-close`; the grid's menu is internal state with no events, so it uses the Popover API directly and returns focus
  to the header on Escape itself.
- `columnOrder` and `columnPinning` are the model's `GridState` entries. Every change goes through a cancelable
  `ui-column-move` `{ column, columnOrder, columnPinning }` (one event for moves and pins, since pinning moves the column
  too); setting either property from code fires nothing.

## Inline editing (P2-08)

- TDD §19 feature module: `data-grid/editing.ts` is imported when a column has `editable` (`true`, or a function of
  the row). It renders the editor, reads its value and writes a committed value; the grid keeps which cell is edited,
  the keys and the event.
- Enter or F2 on an editable data cell, or a double click on it, replaces the cell content with a native `<input>`
  (`type="number"` when the value is a number, else text) named by the column header, focused with its text selected.
  In editable cells Enter and the double click edit instead of activating the row; elsewhere they still fire
  `ui-row-activate`. Cells that cannot be edited get `aria-readonly="true"` (only in grids with an editable column).
- While editing, the input keeps its keys (arrows move the caret). Enter commits and Escape cancels, both returning
  focus to the cell; focus leaving the editor (Tab, a click elsewhere) commits and focus stays where it went. The edited
  row is the focused row, so it stays rendered while the grid scrolls.
- Commit: the value is read back (a number input gives a number, or `null` when emptied). When it differs
  (`Object.is`) from the old value, the cancelable `ui-cell-edit-commit` `{ row, key, column, index, value, oldValue }`
  fires. Unless cancelled, the value is written into the row object (`row[field]`, else `row[id]`) and the client
  pipeline runs again, so sorting and filters apply to the new value. A column with only an `accessor` is not written:
  the app stores the value and passes new `rows`. Cancelling keeps the old value (validation). No event fires for an
  unchanged value, for Escape, or when `rows` is set from code.

## CSV export (P2-09)

- TDD §19: "CSV export, loaded when `exportCsv()` is called". The method imports `data-grid/model/csv.js` (written and
  Node-tested in P2-01) on its first call, so a grid that never exports never loads it.
- It serialises the model, not the DOM: every row in the result across pages (virtualised rows included), the visible
  columns in display order (pinning and `columnOrder` applied; the selection column is not data), the header from
  `header`, cells through the column's `format` unless `useColumnFormat: false`, or a per-column formatter.
- RFC 4180 output (CRLF, quoting of fields with the delimiter, quotes or line breaks). Formula guard (OWASP CSV
  injection): text starting with `=`, `+`, `-`, `@`, tab or CR gets a `'` prefix; plain numbers such as `-12.5` stay
  numeric.
- `filename` also downloads it: a `text/csv;charset=utf-8` Blob URL on a temporary `<a download>`, revoked after the
  click. `bom: true` helps Excel read UTF-8. No event fires.

## Server data source (P2-10)

- `dataSource` switches the grid to the model's server mode (P2-01 `ServerRowSource`). Client and server mode are
  different models, so setting or clearing `dataSource` creates a new model and carries the state (sort, filters,
  selection, columns) over. A new `dataSource` object reloads.
- Requests: before the view is known, the first 100 rows; then the rendered window (5 rows of overscan each way) plus
  one window more after it, debounced 100 ms (TDD §19). The window is reported to the model in `update()`, after the
  virtualiser computed it and before render, so reporting it does not cause another update. A new sort or filter drops
  the loaded rows and aborts the request in flight; late responses for an older query or range are dropped even when the
  data source ignores the signal.
- Rendering: rows not loaded yet render with empty cells and a placeholder bar (`data-loading`), keeping their
  `aria-rowindex`; the grid has `aria-busy="true"` while a request is pending and `aria-rowcount="-1"` until the first
  total arrives. Sorting and filtering are not done on the client: `sort` and `filters` go to the server as plain data,
  and the events fire as in client mode.
- Selection is by key (`selected`). "Select all" and Ctrl+A are client-only: `selected` is a key list, and the model's
  `{ mode: 'all', except }` (TDD §19) has no property yet (open question). A `set` filter lists only values from `rows`,
  which are empty in server mode.
- `exportCsv()` sends one request for the whole result (`start: 0, end: total`) and serialises that.
- Disconnecting destroys the model (aborts the request and timers); connecting again creates a new one from the same
  state. Errors from `getRows` are the data source's to show; setting `dataSource` again retries.

## Built-in strings and formatting

New keys in `@heliumui/core/localize`: `sortedAscending(column)`, `sortedDescending(column)`, `sortCleared` (P2-04);
`filterColumn(column)` ("Filter Name"), `filterFrom`, `filterTo`, `filterAll`, `rowCount(count)` (P2-05);
`columnResized(column, width)` ("Name, 180 pixels", P2-06); `columnOptions(column)`, `moveColumnLeft`, `moveColumnRight`,
`pinColumnLeft`, `pinColumnRight`, `unpinColumn`, `widenColumn`, `narrowColumn`, `columnMoved(column, position)` (P2-07). Reused:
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
- **Editing extras** not in TDD §19: typing a character on a cell to start editing with that character, per-column
  editors (select, date, checkbox) and parsing or validation hooks. Today the editor is text or number and validation
  is the app's `preventDefault()` on `ui-cell-edit-commit`. Writing into the row object mutates app data; apps that
  keep rows immutable cancel the event and pass new `rows`.
- **Select all in server mode.** The model stores `{ mode: 'all', except }` without row data, but the public API is
  `selected: string[]`. A `selectionState` property (or an "all" flag in `ui-selection-change`) would expose it; until
  then server-mode grids offer row selection only.
- **Server errors.** The grid shows no error state; the data source handles rejections. A `ui-load-error` event or an
  error slot would need design.
