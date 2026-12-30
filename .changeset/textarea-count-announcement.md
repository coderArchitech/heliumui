---
'@heliumui/ui': patch
---

`ui-textarea`: with `maxlength`, screen-reader users now hear the character count ("190 of 200 characters") as they near the limit (WCAG 4.1.3). Once fewer than 10% of `maxlength` characters are left (at least 10), the count is announced politely 500 ms after the user stops typing, never on every keystroke and never when `value` is set from code. It uses the existing `characterCount` translation.
