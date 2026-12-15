---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/vue': minor
'@heliumui/angular': minor
---

New `<ui-stepper>` and `<ui-step>` (experimental), imported from `@heliumui/ui/stepper`: the steps of a multi-step process, with the current step and each step's status.

```html
<ui-stepper label="Checkout" value="shipping" linear>
  <ui-step value="cart" status="complete" description="Done">Cart</ui-step>
  <ui-step value="shipping">Shipping</ui-step>
  <ui-step value="payment">Payment</ui-step>
</ui-stepper>
```

- `status` (`complete`, `error`) on each step is set by the app; say it in the step's `description` too.
- `linear` lets the user go to a step only when every step before it is complete.
- Choosing a step fires a cancelable `ui-change`, the hook for validating the current step; `next()` and `previous()` move without firing it.
- `orientation="vertical"` lays the steps out in a column.
