---
'@heliumui/ui': minor
'@heliumui/core': minor
---

New `<ui-textarea>` (experimental), imported from `@heliumui/ui/textarea`: a multi-line text field with a label, hint and inline validation, associated with its form like `ui-input`.

```html
<ui-textarea name="feedback" label="Feedback" maxlength="200" resize="auto" required></ui-textarea>
```

- `rows` (default 3) and `resize`: `vertical` (default), `none`, or `auto` to grow and shrink with the content up to `--ui-textarea-max-height`.
- `maxlength` shows a translated character count under the field ("12 of 200 characters"), read with the field's description.
- `value` and `input` are the binding pair for Vue `v-model`, Angular forms and React.

`@heliumui/core`: translations gain the `characterCount(count, max)` key. Custom translation objects typed as `Translation` need to add it.
