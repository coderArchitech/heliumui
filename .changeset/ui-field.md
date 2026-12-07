---
'@heliumui/ui': minor
---

New `<ui-field>` (experimental), imported from `@heliumui/ui/field`: label, hint, inline error and required marker for a control that has none of its own, such as a native `<select>`, a date input or a third-party widget.

```html
<ui-field label="Country" hint="Where the company is registered.">
  <select name="country" required>…</select>
</ui-field>
```

- The field gives the slotted control its label as `aria-label`, its hint and error as `aria-description`, and `aria-invalid` while an error shows. It never overwrites ARIA attributes you set yourself.
- The control's own validation message shows inline after the user leaves it or tries to submit (the native bubble is suppressed), and hides again on `form.reset()`. The `error` attribute or slot shows an app message at once.
- `required` shows the marker; set `required` on the control for validation. Clicking the label focuses the control.
- Not needed for `ui-input`, `ui-checkbox` and the other `ui-*` form controls, which have this built in.
