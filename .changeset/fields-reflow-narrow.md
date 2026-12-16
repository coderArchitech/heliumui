---
'@heliumui/ui': patch
---

`ui-input`, `ui-number-input`, `ui-date-picker` and `ui-date-range-picker` now shrink to fit a narrow grid or flex column instead of overflowing it, so forms reflow at 320 CSS px without horizontal scrolling (WCAG 1.4.10). Their native input no longer sets a minimum width of its own.
