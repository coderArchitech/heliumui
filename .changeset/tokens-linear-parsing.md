---
'@heliumui/tokens': patch
---

`createBrandTheme()` and `parseColor()` now reject very long malformed lengths and `oklch()` strings immediately. Before, a crafted value could keep them busy for about a second each. Valid input is parsed the same as before.
