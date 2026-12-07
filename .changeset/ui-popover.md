---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-popover>` (experimental), defined by `@heliumui/ui/popover`: a non-modal panel of rich content that opens from a trigger, in the top layer, placed next to the trigger.

```html
<ui-popover label="Shipping details">
  <ui-button slot="trigger">Shipping</ui-button>
  <p>Orders placed before 2 pm ship the same day.</p>
</ui-popover>
```

- Clicking the `trigger` slot's element opens and closes the panel; the popover sets the trigger's `aria-expanded` and `aria-haspopup="dialog"`.
- The panel is a `dialog` named by the `label` attribute (not shown) or the `label` slot (a visible heading).
- A click outside or Escape closes it. Opening moves focus to an `autofocus` element in the content, else to the panel; Escape and the trigger return focus to the trigger.
- `placement` is `block-end` (default), `block-start`, `inline-end` or `inline-start`; the panel flips when there is no room and mirrors in right-to-left pages.
- `ui-open` fires when the user opens it; `ui-close` (`detail.source`: `trigger`, `escape`, `light-dismiss`) when a user action closes it, cancelable except for `light-dismiss`. `open`, `show()`, `hide()` and `toggle()` fire nothing.
- React `Popover` (`onUiOpen`, `onUiClose`), Angular `UiPopoverComponent` (`(uiOpen)`, `(uiClose)`) and Vue `UiPopover` are generated.
