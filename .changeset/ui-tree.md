---
'@heliumui/ui': minor
'@heliumui/core': patch
'@heliumui/react': minor
'@heliumui/vue': minor
'@heliumui/angular': minor
---

New `<ui-tree>` and `<ui-tree-item>` (experimental), imported from `@heliumui/ui/tree`: a hierarchy with the APG tree keyboard, single or multiple selection and lazily loaded children.

```html
<ui-tree label="Files" selection="single">
  <ui-tree-item value="src" label="src" expanded>
    <ui-tree-item value="index" label="index.ts"></ui-tree-item>
  </ui-tree-item>
  <ui-tree-item value="remote" label="Remote" lazy></ui-tree-item>
</ui-tree>
```

- Arrow keys move, expand and collapse (mirrored in RTL), `*` expands siblings, typing jumps by name.
- `ui-selection-change` (cancelable) reports the selected values; `ui-open`/`ui-close` (cancelable) fire from the item the user toggled.
- A `lazy` item fires a cancelable `ui-load-children` on its first expand and is busy until you add its children (or settle the promise passed to `event.detail.waitUntil()`).

`RovingTabindexController` now moves from the innermost item when items are nested.
