---
'@heliumui/ui': minor
---

Add `<ui-button>` (beta), imported from `@heliumui/ui/button`:

- Variants `primary`, `secondary` (default), `tertiary`, `danger` and `ghost`; sizes `sm`, `md` and `lg`; `prefix` and `suffix` slots for icons and counts.
- Works in forms like a native button: `type="submit"` validates the form (showing inline errors and focusing the first invalid field) and submits it with the button's `name` and `value`; `type="reset"` resets it. The default `type` is `button`, so it never submits by accident.
- `loading` shows a spinner and blocks activation while keeping the button focusable (`aria-busy`, `aria-disabled`).
- `href` (and `target`) renders a link styled as a button.
- Theming hooks: `--ui-button-radius`, `--ui-button-height`, `--ui-button-padding-inline`, `--ui-button-gap`, `--ui-button-primary-bg`/`-fg`, `--ui-button-danger-bg`/`-fg`, and the parts `control`, `label`, `prefix` and `suffix`.

```html
<script type="module">
  import '@heliumui/ui/button';
</script>
<ui-button variant="primary" type="submit">Save changes</ui-button>
```
