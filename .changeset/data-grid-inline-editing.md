---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

`<ui-data-grid>`: inline editing. Mark a column `editable` (or `editable: (row) => boolean`) and users can edit its cells: Enter, F2 or a double click opens an input, Enter commits, Escape cancels, and leaving the editor commits. The editing code loads only when a column is editable.

```js
grid.columns = [{ id: 'name', header: 'Name', editable: true }, ...];
grid.addEventListener('ui-cell-edit-commit', (e) => {
  if (!valid(e.detail.value)) e.preventDefault(); // keeps the old value
  else save(e.detail.key, e.detail.column, e.detail.value);
});
```

`ui-cell-edit-commit` (`detail.row`, `key`, `column`, `index`, `value`, `oldValue`) is cancelable and fires only when the user changed the value. Unless it is cancelled, the grid writes the value into the row (`row[field]`, else `row[id]`) and sorts and filters again. Cells that cannot be edited are marked `aria-readonly`.
