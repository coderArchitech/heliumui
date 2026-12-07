---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-tooltip>` (experimental), defined by `@heliumui/ui/tooltip`: a short text that describes a control, shown next to it on hover and on keyboard focus.

```html
<ui-tooltip content="Moves the file to the trash for 30 days">
  <ui-icon-button slot="trigger" label="Delete" icon="trash"></ui-icon-button>
</ui-tooltip>
```

- Shows after the pointer rests on the trigger for `delay` ms (500 by default) and at once on keyboard focus; never on a click or tap.
- Stays while the pointer moves onto it or the trigger has keyboard focus; hides when both are gone, or on Escape (WCAG 1.4.13).
- Adds its text to the trigger's description (`aria-description`, on the inner button of `ui-button` and `ui-icon-button`), never its name.
- `content` or slotted text, `placement` (`block-start` by default, flips and mirrors), `disabled`; `ui-open` and cancelable `ui-close` (`pointer`, `blur`, `escape`) on user actions only.

`@heliumui/core`: `OverlayController` takes `returnFocus: false` for overlays that never take focus.
