---
'@heliumui/ui': minor
---

New `<ui-avatar>` and `<ui-avatar-group>` (experimental), imported from `@heliumui/ui/avatar` and `@heliumui/ui/avatar-group`.

```html
<ui-avatar src="/people/ada.jpg" label="Ada Lovelace"></ui-avatar>

<ui-avatar-group label="Project members" max="3">
  <ui-avatar label="Ada Lovelace"></ui-avatar>
  <ui-avatar label="Grace Hopper"></ui-avatar>
  <ui-avatar label="Alan Turing"></ui-avatar>
  <ui-avatar label="Edsger Dijkstra"></ui-avatar>
</ui-avatar-group>
```

- `ui-avatar` shows the image, else initials (from `initials` or `label`), else the `icon` slot, else a person glyph; a broken image falls back the same way. `label` names it for screen readers; without it the avatar is decorative. `size` (`sm`, `md`, `lg`), `shape` (`circle`, `square`), and `--ui-avatar-size`, `--ui-avatar-bg`, `--ui-avatar-color`, `--ui-avatar-radius`.
- `ui-avatar-group` overlaps its avatars, sizes them with its own `size`, and with `max` shows a "+N" count (`count` part) for the rest, without changing your markup. `label` names the group. Style it with `--ui-avatar-group-overlap` and `--ui-avatar-group-ring-color`.
