---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-alert>` (experimental), defined by `@heliumui/ui/alert`: a message about the page or a task.

```html
<ui-alert variant="danger" label="Payment failed" dismissible>
  The card was declined. Check the details or use another card.
  <ui-button slot="actions" size="sm">Try again</ui-button>
</ui-alert>
```

- `variant`: `info` (default), `success`, `warning`, `danger`. Warnings and errors are announced at once (`role="alert"`), information and success politely (`role="status"`).
- `label` (or the `label` slot) for the title, the default slot for the message, `actions` for buttons or links, `icon` to replace the status icon.
- `dismissible` adds a "Close" button: a click fires a cancelable `ui-close` and the alert sets `hidden`; `preventDefault()` keeps it shown. Never fired from code.
