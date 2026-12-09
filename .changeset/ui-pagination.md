---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-pagination>` (experimental), defined by `@heliumui/ui/pagination`.

```html
<ui-pagination total="248" page="3" page-size="10"></ui-pagination>
```

- Previous and next, page numbers with gaps past 7 pages, the range shown ("21–30 of 248"), and a "Rows per page" select when `pageSizes` is set.
- `ui-change` (cancelable, `detail.page` and `detail.pageSize`) fires when the user asks for a page or size; setting properties from code fires nothing.

`@heliumui/core/localize`: new translation keys `pagination`, `previousPage`, `nextPage`, `goToPage(page)` and `itemRange(start, end, total)`. Apps that register their own `Translation` objects must add them (TypeScript reports the missing keys).
