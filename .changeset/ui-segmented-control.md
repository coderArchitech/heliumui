---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/vue': minor
'@heliumui/angular': minor
---

New `<ui-segmented-control>` and `<ui-segment>` (experimental), imported from `@heliumui/ui/segmented-control`: a compact, form-associated single choice of two to five options.

```html
<ui-segmented-control label="Period" name="period" value="week">
  <ui-segment label="Day" value="day"></ui-segment>
  <ui-segment label="Week" value="week"></ui-segment>
  <ui-segment label="Month" value="month"></ui-segment>
</ui-segmented-control>
```

- Same behaviour as `ui-radio-group`: one tab stop with arrow keys (mirrored in right-to-left text), `required` validation, the value submitted under `name`, `input`/`change` only on user interaction.
- `size`, `orientation="vertical"`, an `icon` slot per segment, and icon-only segments named with `aria-label`.
- Bind it with `v-model` (Vue), `formControl`/`ngModel` (Angular, `UiSelectValueAccessor`) or `value` + `onChange` (React `SegmentedControl` and `Segment`).
- `ui-radio` no longer warns about a missing label when it has an `aria-label`.
