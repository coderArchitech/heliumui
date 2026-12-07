---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-dialog>` (experimental), defined by `@heliumui/ui/dialog`: a modal dialog in a native `<dialog>`, with `confirm()` and `alert()` helpers.

```js
import { confirm } from '@heliumui/ui/dialog';
if (await confirm({ label: 'Delete 3 files?', message: 'You cannot undo this.', confirmLabel: 'Delete', danger: true })) {
  remove();
}
```

- `open` (or `show()`/`hide()`) opens and closes it without events; Escape, the close button and, with `light-dismiss`, a backdrop click fire a cancelable `ui-close` (`escape`, `close-button`, `backdrop`).
- Focus moves to `[autofocus]`, the first focusable element or the dialog, and returns on close; page scrolling is locked while any dialog is open.
- `label` (or the `label` slot), `footer` slot, `size` (`sm`, `md`, `lg`), `alert` (`role="alertdialog"`, no close button).

`@heliumui/core`: new `@heliumui/core/modal` (modal stack, counted scroll lock, `onModalChange()`, `placeInModal()`). `announce()` now writes into the topmost open modal dialog, where screen readers can read it, instead of the inert page.
