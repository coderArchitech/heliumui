---
'@heliumui/ui': patch
---

`ui-file-upload`: long file names in the file list now wrap onto more lines instead of being cut off with an ellipsis, so the full name is always visible, also on narrow screens and with increased text spacing (WCAG 1.4.10, 1.4.12). A name without spaces breaks anywhere. Rows with long names get taller.
