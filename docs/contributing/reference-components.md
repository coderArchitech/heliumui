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

## Size

Budgets are brotli, from `.size-limit.json` (TDD §25). The `css` templates are minified at build time (docs/contributing/codegen.md, "CSS minification in the builds").

| Entry | Budget | Measured |
| --- | --- | --- |
| `ui-button` (simple) | 1.5 kB | 1.49 kB |
| runtime (Lit + core used by components) | 7 kB | 6.2 kB with `ui-button` |

Lit alone is about 5.3 kB of the 7 kB runtime budget, so the remaining core modules have little room: `LocalizeController` (0.6 kB) or `OverlayController` will not fit alongside `FormAssociated`, `HasSlotController`, the glyphs and `focusRing`. Raise this with P0-04 / R-10 before the overlay components land.
