---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

`<ui-data-grid>`: server data source. Set `dataSource` instead of `rows` to load rows from a server as the user scrolls:

```js
grid.dataSource = {
  async getRows({ start, end, sort, filters, signal }) {
    const res = await fetch(`/api/orders?${query({ start, end, sort, filters })}`, { signal });
    return res.json(); // { rows, total }
  },
};
```

The grid requests the rows in view plus one view more, 100 ms after scrolling, sorting or filtering stops, and aborts requests it no longer needs. Sorting and filtering are sent to the server. Rows still loading show placeholders and the grid is `aria-busy`. Row selection works by key ("select all" is client-only for now), and `exportCsv()` fetches the whole result from the data source.
