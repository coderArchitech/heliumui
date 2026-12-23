---
'@heliumui/core': patch
---

Smaller base runtime (6,999 → 6,967 B brotli) and `@heliumui/core/localize` (1,500 → 1,495 B), with no change in behaviour: the CSS in `UiElement.baseStyles` and `glyphStyles` is minified at build time, as component styles already were.
