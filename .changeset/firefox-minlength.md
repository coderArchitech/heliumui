---
'@heliumui/ui': patch
---

`ui-input` and `ui-textarea`: `minlength` and `maxlength` validation (`tooShort`, `tooLong`) now works in Firefox after the user types. The components no longer rewrite the native control's value after each keystroke, which made Firefox treat the value as set by script.
