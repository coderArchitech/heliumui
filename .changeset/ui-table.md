---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-table>` (experimental), defined by `@heliumui/ui/table`: a styled, semantic data table for up to a few hundred rows.

```js
table.columns = [
  { id: 'name', header: 'Name', sortable: true },
  { id: 'seats', header: 'Seats', sortable: true, align: 'end' },
];
table.rows = [{ id: '1', name: 'Ada', seats: 12 }];
```

- Sortable headers (`aria-sort`), sorted in the table or by the app (`manual-sort`); cancelable `ui-sort-change`.
- `selection="single"` or `"multiple"` with `selected` keys and a cancelable `ui-selection-change`.
- Sticky header inside a capped height (`--ui-table-max-height`), row height from the density tokens, `format` and `cell` renderers.

`@heliumui/core/localize`: new translation keys `selectAllRows` and `selectRow(name)`.
