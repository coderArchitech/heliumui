---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-toast>` and `<ui-toast-region>` (experimental) and the `toast()` function, from `@heliumui/ui/toast`: short notifications in the bottom inline-end corner, announced to screen readers without moving focus.

```js
import { toast } from '@heliumui/ui/toast';
toast('Message sent');
toast({ message: 'File deleted', action: { label: 'Undo', onClick: restore } });
```

- `variant` (`info`, `success`, `warning`, `danger`), `label`, `duration` (5000 ms by default, `0` to stay). Toasts with an action stay until closed.
- At most three show at once; the rest wait. Hovering or focusing the stack pauses the timers; Alt+T moves focus to it.
- While a `ui-dialog` is open the toasts appear inside it, above the dialog, and stay usable.
- The close button, the timer and an action fire a cancelable `ui-close` (`close-button`, `timeout`, `action`).
