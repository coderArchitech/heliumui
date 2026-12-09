---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-virtual-list>` (experimental), defined by `@heliumui/ui/virtual-list`: a scrolling list of any length that renders only the items in view.

```js
list.items = Array.from({ length: 100_000 }, (_, i) => `Item ${i + 1}`);
list.renderItem = (item) => html`<strong>${item}</strong>`;
list.scrollToIndex(5000, 'start');
```

- Every item has the same height: `item-size`, or the density's row height by default.
- Items are a `list` with `aria-posinset`/`aria-setsize` for the whole list.

`@heliumui/core/virtualizer` (new entry): `VirtualizerController` for components that window long lists (range, spacer size, scaled scrolling past browser height limits, `scrollToIndex`), and the pure `computeRange()`.
