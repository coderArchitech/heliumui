---
'@heliumui/core': patch
'@heliumui/ui': patch
---

`ui-checkbox` renders about 35% faster (1,000 checkboxes: ~126 ms to ~74–83 ms in Chromium), and form controls do less work on first render:

- `ui-checkbox` draws its check or dash glyph only when checked or indeterminate (the `icon` part is still there, empty when unchecked), and lays the box out with flexbox instead of grid. The host is now exactly as tall as its 24px target row (it was 2px taller from an inline line box).
- `ui-checkbox`, `ui-input` and the `FormAssociated` mixin no longer write attributes for untouched defaults: a new element no longer gets `size="md"`, `hint=""` or `type="text"` attributes, and removing one of these attributes restores the default value. Set the property or attribute explicitly if your CSS selects on a default such as `[size='md']`.
- `FormAssociated` sets the form value once on first render (the checkbox set it twice) and passes the inner control's `ValidityState` to `setValidity()` directly, which also makes the shared runtime 92 bytes smaller.
