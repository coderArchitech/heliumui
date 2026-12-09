---
'@heliumui/ui': minor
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
- `scrollToIndex()` and `ui-viewport-change` (the rows in view, for analytics or prefetching).
