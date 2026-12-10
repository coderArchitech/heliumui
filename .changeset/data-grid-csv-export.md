---
'@heliumui/ui': minor
---

`<ui-data-grid>`: CSV export. `await grid.exportCsv()` returns the sorted and filtered rows (all of them, not only the rendered ones) and the visible columns in display order as RFC 4180 CSV, using each column's `format`. Formula-like text is prefixed with `'` so spreadsheets do not run it. Pass `{ filename: 'orders.csv' }` to download the file as well, `{ rows: 'selected' }` for the selected rows, and `delimiter`, `header`, `bom`, `formatters` or `columns: 'all'` to adjust the output. The CSV code loads on the first call.
