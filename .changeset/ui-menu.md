---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-menu>`, `<ui-menu-item>` and `<ui-menu-group>` (experimental), defined by `@heliumui/ui/menu`: a menu of commands that opens from a trigger button.

```html
<ui-menu>
  <ui-button slot="trigger">Actions</ui-button>
  <ui-menu-item value="rename">Rename</ui-menu-item>
  <ui-menu-item type="checkbox" value="grid" checked>Show grid</ui-menu-item>
  <ui-menu-item>
    Share
    <ui-menu-item slot="submenu" value="email">Email</ui-menu-item>
  </ui-menu-item>
</ui-menu>
```

- `ui-select` (cancelable) with the item, its `value` and new `checked` state; the menu then closes and focus returns to the trigger.
- Checkbox and radio items, labelled groups, nested submenus (ArrowRight, Enter, click or hover), typeahead, roving focus, `prefix` and `suffix` slots.
- `placement` `block-end` or `block-start`; the menu and its submenus mirror in RTL.

