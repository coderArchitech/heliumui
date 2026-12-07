---
'@heliumui/ui': minor
---

New `<ui-progress>` (experimental), imported from `@heliumui/ui/progress`: a progress bar with a label.

```html
<ui-progress label="Uploading report.pdf" value="40"></ui-progress>
<ui-progress label="Step 3 of 5" value="3" max="5"></ui-progress>
<ui-progress label="Preparing export"></ui-progress>
```

- `value` out of `max` (default 100), clamped; without `value` the bar is indeterminate.
- `label` (attribute or `label` slot) is shown above the bar and names it for screen readers.
- Style it with `--ui-progress-height`, `--ui-progress-track-color`, `--ui-progress-indicator-color` and `--ui-progress-radius`, and the `label` and `control` parts. The bar fills from the right in right-to-left pages.
