---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/vue': minor
'@heliumui/angular': minor
---

New `<ui-side-nav>`, `<ui-side-nav-group>` and `<ui-side-nav-item>` (experimental), imported from `@heliumui/ui/side-nav`: the main navigation of an application, with expandable groups and the current page marked.

```html
<ui-side-nav label="Main">
  <ui-side-nav-item href="/"><ui-icon slot="icon" name="home"></ui-icon>Home</ui-side-nav-item>
  <ui-side-nav-group label="Orders" expanded>
    <ui-icon slot="icon" name="folder"></ui-icon>
    <ui-side-nav-item href="/orders" current>Open orders</ui-side-nav-item>
    <ui-side-nav-item href="/orders/archive">Archive</ui-side-nav-item>
  </ui-side-nav-group>
</ui-side-nav>
```

- `current` marks the page the user is on (`aria-current="page"`); groups fire cancelable `ui-open`/`ui-close` when the user toggles them.
- `collapsed` narrows it to an icon rail; names stay the accessible names and become tooltips.
- Without `label` it renders no landmark of its own, for use in `ui-app-shell`'s `nav` slot.
