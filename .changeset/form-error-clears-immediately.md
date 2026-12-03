---
'@heliumui/core': patch
'@heliumui/ui': patch
---

Form controls (`ui-input`, `ui-checkbox` and anything built on `FormAssociated`) now remove their inline error as soon as the value becomes valid, instead of when the control loses focus. Before, the late removal shifted the layout under the pointer and could swallow the next click (for example on the submit button). The error still appears only after the user leaves the field or tries to submit. A changed custom message (`setCustomValidity()`) also shows right away, and `await el.updateComplete` already includes the re-render.
