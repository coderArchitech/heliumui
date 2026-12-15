---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/vue': minor
'@heliumui/angular': minor
---

New `<ui-list>` (experimental), imported from `@heliumui/ui/list`: a keyboard-navigable list whose items the user can select and activate. Lists longer than 100 items render only the items in view.

```html
<ui-list label="Reviewers" selection="multiple"></ui-list>
<script type="module">
  const list = document.querySelector('ui-list');
  list.items = [
    { value: 'ada', label: 'Ada Lovelace', description: 'Analyst' },
    { value: 'grace', label: 'Grace Hopper' },
  ];
  list.addEventListener('ui-selection-change', (e) => console.log(e.detail.selected));
</script>
```

- `selection` is `none` (items are actions), `single` or `multiple`; `selected` holds the selected values, and user changes fire a cancelable `ui-selection-change`.
- Enter, a double click (or a click when `selection` is `none`) fires `ui-item-activate`.
- `renderItem(item, index)` draws custom item content; `scrollToIndex()` scrolls an item into view.

`TypeaheadController` from `@heliumui/core/typeahead` now also matches data items (pass `text`, and `skip` for disabled ones).
