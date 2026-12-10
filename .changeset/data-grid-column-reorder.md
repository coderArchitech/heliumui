---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

`<ui-data-grid>`: column reorder and pinning. Set `reorderable` and users can move a column by dragging its header (within its pinned group) or with Alt+Shift+ArrowLeft/ArrowRight, and pin or unpin it from a new column menu on each header (the dots button, or Alt+ArrowDown). The code loads only when it is used.

```js
grid.reorderable = true;
grid.columnOrder = saved.order; // ['team', 'name', ...]
grid.columnPinning = saved.pinning; // { name: 'start' }
grid.addEventListener('ui-column-move', (e) => save(e.detail));
```

`ui-column-move` (`detail.column`, `columnOrder`, `columnPinning`) is cancelable and fires on user changes only. A `resizable` grid gets the column menu too, with Wider and Narrower, so columns can be resized without dragging. New `@heliumui/core/localize` keys: `columnOptions(column)`, `moveColumnLeft`, `moveColumnRight`, `pinColumnLeft`, `pinColumnRight`, `unpinColumn`, `widenColumn`, `narrowColumn` and `columnMoved(column, position)`.
