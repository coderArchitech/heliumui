---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

`<ui-data-grid>`: column resize. Set `resizable` and users can drag the edge of a header, or press Alt+ArrowLeft or Alt+ArrowRight on it, to change a column's width (within its `minWidth` and `maxWidth`). The code loads only when `resizable` is set.

```js
grid.resizable = true;
grid.columnWidths = saved; // { name: 220 }: restore a layout
grid.addEventListener('ui-column-resize', (e) => save(e.detail.columnWidths));
```

`ui-column-resize` (`detail.column`, `width`, `columnWidths`) fires once per drag or key press and is cancelable; setting `columnWidths` from code fires nothing. The new width is announced with the new `@heliumui/core/localize` key `columnResized(column, width)`.
