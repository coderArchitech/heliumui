# Reference components (P0-45)

`ui-button`, `ui-input` and `ui-checkbox` are the pilot components that every later component copies (TDD §8, task P0-45, Gate A). This page records the decisions made while building them and where they differ from the TDD's sketches. The API of each one is in its Storybook page (generated from the manifest).

## Shared decisions

- **No decorators.** Reactive properties are declared with `static properties` (as `FormAssociated` does in core) and documented with JSDoc on the class fields. With decorators the library build emits a decorator helper module and every component pulls in `lit/decorators.js`; together that pushed `ui-button` over its 1.5 kB budget and the shared runtime toward 7 kB. The TDD shows decorators. Components may still use them, at that cost.
- **No Lit directives** (`ifDefined`, `live`) in the pilots: optional attributes bind `value ?? nothing`, and `ui-input` syncs the native value itself in `updated()`. The directive module is about 0.4 kB of shared runtime, which the 7 kB budget cannot spare (see "Size" below).
- **`@status beta`**, not `stable` as the TDD shows for `ui-button`: the Definition of Done still needs the people steps (design and accessibility sign-off, NVDA/VoiceOver pass, Firefox/WebKit runs, playground verification). Promote to `stable` when they are done.
- **Story titles** use the category (`Actions/Button`, `Forms/Input`, `Forms/Checkbox`) because the components are beta.
- **Play functions** find the host by its slotted or label text (`canvas.getByText`). Testing Library queries do not cross shadow roots, so `getByRole` cannot reach the inner native control. Unit tests use Vitest's `page.getByRole`, which does.
- **Unit tests run without token CSS**, so anything that depends on token values (target size, colours) is asserted in stories, where the theme is loaded: the `CompactTargetSize` stories check 24 × 24 px in compact density, and axe checks contrast in each theme (`STORYBOOK_THEME`).

## `ui-button`

- **Click handling sits on the host**, not the inner `<button>`, so `el.click()` from code submits or resets the form like a native button. While `disabled` or `loading` the handler calls `preventDefault()` and `stopImmediatePropagation()`.
- **Submit validates first.** `checkValidity()` fires `invalid` on each invalid control (which shows their inline errors), then `focusFirstInvalid(form)` moves focus, because cancelling `invalid` also stops the browser from focusing. Only a valid form (or `novalidate`) is submitted through the TDD's temporary native submit button, which carries `name`/`value` and becomes `SubmitEvent.submitter`; it has `formNoValidate` because validation already ran.
- **Fieldset disabling** comes from `formDisabledCallback` into a private flag, so `disabled` keeps the author's value (same decision as `FormAssociated`, docs/contributing/core.md).
- **No `spinner` part.** TDD §8 renders `part="spinner"`, which is not in the fixed part vocabulary (TDD §9). The spinner has no part; style it through `loading` (`ui-button[loading]`).
- **Loading** follows the TDD: `aria-busy="true"` and `aria-disabled="true"`, focusable. There is no visually hidden "Loading" text, which would need `LocalizeController` (0.6 kB of shared runtime). Apps announce the outcome with `announce()`.
- **`tertiary`** has no tokens of its own: it uses the link text colour on a transparent background with the ghost hover token. **No `:active` colours**: the action tokens have them, but they did not fit the budget; hover and the focus ring remain.
- **CSS custom properties**: `--ui-button-radius`, `-height`, `-padding-inline`, `-gap`, and background and text colour for `primary` and `danger` (the TDD shows `--ui-button-primary-bg`). More can be added without a breaking change.
- `@reserve display: inline-block; min-block-size: var(--ui-control-height-md)` gives the TDD §9 `:not(:defined)` rule in `global.css`.

## `ui-input`

- **`validationTarget` is a field set in `firstUpdated()`**, not `@query` (no decorators). The mixin's `updated()` runs after `firstUpdated()`, so validity is mirrored from the first update.
- **The native value is bound with `.value=${this.value}`**, without `live()`. `value` always mirrors what the user typed (`setUserValue()` on every `input`), so the last committed binding value matches the field and Lit re-applies any value set from code.
- **`hint` attribute** next to the `hint` slot, like `label`, so plain help text needs no markup (frameworks, CDN pages). The label, hint and affix wrappers are not rendered (or `hidden`) when empty; the error part always exists, because a live region must be in the tree before its text changes.
- **Implicit submission.** The inner `<input>` sits in a shadow root, outside the form, so the browser never submits on Enter. `ui-input` does: it clicks the form's first element with `type === 'submit'` (native or `ui-button`) unless it is disabled; with no submit button it validates (`checkValidity()`, then `focusFirstInvalid()`) and calls `requestSubmit()`. The native rule that blocks implicit submission for forms with several fields and no button is not copied. Listed in `inputKeyboard` with Escape.
- **Clear button** (`clearable`, from the TDD's prop list): pointer-only (`tabindex="-1"`, `aria-hidden="true"`), like the native search field's, with Escape as the keyboard equivalent. An exposed button would need a translated name ("Clear entry") from `LocalizeController`, which does not fit the runtime budget. Escape clears only when there is a value, and then stops propagation so a surrounding dialog stays open. Clearing fires `input` and `change`.
- **Focus ring** on the `field` part with `:focus-within` instead of `focusRing()` on the native input, so the ring surrounds prefix and suffix too. Text inputs match `:focus-visible` whenever focused, so this is equivalent.
- **`@size medium`**: form controls with label, hint, validation and form association do not fit the 1.5 kB `simple` tier (input is 1.91 kB). The TDD names only the button's tier.
- `checkValidity()` and `reportValidity()` fire `invalid`, which `FormAssociated` treats as a submit attempt, so calling them shows the inline error, as `form.requestSubmit()` does.

## `ui-checkbox`

- **`checked` and `defaultChecked`** mirror the native pair: the `checked` attribute is `defaultChecked` (restored by `form.reset()`), the `checked` property is the live state and is not an attribute (the PRD's "primitives reflect" rule yields to the native reset semantics, as `value`/`defaultValue` do in `FormAssociated`). Setting `checked` from code marks it dirty, so a later `checked` attribute change no longer applies. `checked` has its own accessor (`noAccessor`), like the mixin's `value`.
- **Form value** (TDD §10 table): `value` (default `on`) when checked, otherwise `null`; restore state `"checked"` or `""`.
- **`@model checked change`**: the PRD's Vue/Angular binding pair for a checkbox. `input` fires too, before `change`, on each user toggle.
- **Custom states** `:state(checked)` and `:state(indeterminate)` (TDD §9), plus `user-invalid` from the mixin. Styles use `:state(checked)` and the reflected `indeterminate` attribute.
- **The native checkbox is the box** (`appearance: none`, part `control`), with the glyph from `@heliumui/core/icons` (`check`, `minus`) stacked over it in part `icon`. The `<label>` wraps both, so the whole row is the click target and at least 24 px high.
- **`readonly`**: native checkboxes ignore `readonly`, so the component prevents the click (and the Space key's click) and sets `aria-readonly="true"`; the box stays focusable.
- **Label**: `label` attribute and `label` slot only (no default slot), the same as `ui-input`. `hint` attribute and slot as on `ui-input`.
- **`@size medium`**, for the same reason as `ui-input` (1.65 kB).

## Manifest: inherited form API

The analyzer reads only `@heliumui/ui`'s sources, so the members `FormAssociated` adds (`name`, `value`, `defaultValue`/`value` attribute, `disabled`, `required`, `readonly`, `form`, `validity`, `validationMessage`, `willValidate`, `checkValidity()`, `reportValidity()`, `setCustomValidity()`) were missing from the manifest, and with them from the API tables, the JSX and IDE types and the `@model` check. `heliumuiTagsPlugin` now adds them to every element that uses the mixin, marked `inheritedFrom` (`packages/codegen/src/form-associated-api.ts`); a member the component declares itself wins. `test/form-associated-api.test.ts` fails if the list drifts from `FormAssociatedElement` in core.

## Size

Budgets are brotli, from `.size-limit.json` (TDD §25). The `css` templates are minified at build time (docs/contributing/codegen.md, "CSS minification in the builds").

| Entry | Budget | Measured |
| --- | --- | --- |
| `ui-button` (simple) | 1.5 kB | 1.49 kB |
| `ui-input` (medium) | 4 kB | 1.92 kB |
| `ui-checkbox` (medium) | 4 kB | 1.67 kB |
| base runtime (Lit + base core used by components) | 7 kB | 6.91 kB |
| all components together | 45 kB | 9.9 kB |

Measured 2026-12-03, after the R-13 checkbox optimisation (`perf(checkbox)`), which made the runtime 92 B smaller. Lit alone is about 5.3 kB of the 7 kB base runtime (`UiElement`, `define`, `FormAssociated`, `focusFirstInvalid`, `HasSlotController`, `focusRing`, the glyphs and `glyphStyles`). Since P0-04, `LocalizeController`, `OverlayController` and the other controllers do not count toward the 7 kB: each has its own 1.5 kB entry (overlay 2 kB) and the whole shared runtime is capped at 13 kB (12 kB until the P2-13 amendment) ([ADR-013](../adr/0013-runtime-budget-base-runtime-and-shared-controllers.md)).
