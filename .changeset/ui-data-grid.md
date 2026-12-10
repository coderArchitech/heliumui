---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-data-grid>` (experimental), defined by `@heliumui/ui/data-grid`: a data grid for large data sets.

```js
grid.columns = [
  { id: 'name', header: 'Name', pinned: 'start' },
  { id: 'salary', header: 'Salary', align: 'end', format: (v) => money.format(v) },
];
grid.rows = rows; // 100,000 rows scroll smoothly
```

- Rows, and above 30 columns the columns too, are virtualised; the header is sticky and columns can be pinned to either edge.
- Cells from `format` (text), `cell` (a Lit template) or `renderCell` (mount a framework component; returns a cleanup).
- APG grid keyboard (exported as `dataGridKeyboard`): arrows, Home/End, Ctrl+Home/End, Page Up/Down; Enter or a double click fires `ui-row-activate`.
- Sorting by header (Shift+click for multi-sort) with `sort` and a cancelable `ui-sort-change`; `selection="single"` or `"multiple"` with `selected` keys and a cancelable `ui-selection-change`. Sort changes and selection counts are announced.
- Filtering: `filter` on a column adds a filter row (loaded on demand) with text, number range, date range and set controls; `filters` and a cancelable `ui-filter-change`. The row count is announced.
- `scrollToIndex()` and `ui-viewport-change` (the rows in view, for analytics or prefetching).

`@heliumui/core/localize`: new translation keys `sortedAscending(column)`, `sortedDescending(column)`, `sortCleared`, `filterColumn(column)`, `filterFrom`, `filterTo`, `filterAll` and `rowCount(count)`.
