---
'@heliumui/ui': patch
'@heliumui/core': patch
---

Fixes found by the new settings-form e2e scenario (React, Angular, Vue and plain HTML):

- `ui-checkbox-group` fires one `input` and one `change` per toggle to listeners on the group itself. Listeners on the group (`onChange` in React, `(change)` in Angular, `@change` in Vue) used to see the checkbox's own events as well.
- `ui-checkbox` and `ui-switch`: `value` is the `value` attribute, as on a native checkbox. Setting it from code (as React and Vue do) sets `defaultValue` too, so `form.reset()` no longer turns it back into `on`.
