---
'@heliumui/core': minor
---

Add the shared runtime that `ui-*` components build on. Each module has its own entry point (for example `@heliumui/core/overlay`), and the root entry re-exports them. Every entry point can be imported in Node without a DOM.

- `FormAssociated(UiElement)` (`@heliumui/core/form-associated`) makes a component a real form control. Its value appears in `FormData` under `name`. `form.reset()` restores the `value` attribute, and back/forward navigation restores the value. A disabled `<fieldset>` disables the control. Constraint validation blocks submission. Errors render inline, not as the browser's bubble, and only after the user leaves the field or tries to submit: the `:state(user-invalid)` custom state and the `data-user-invalid` attribute are set then. `setCustomValidity()`, `checkValidity()`, `reportValidity()`, `validity`, `validationMessage` and `willValidate` work as on native inputs. Setting `value` from code fires no events.
- `focusFirstInvalid(form)` focuses the first invalid control in a form, native or custom.
- `OverlayController` (`@heliumui/core/overlay`) opens popovers and dialogs in the browser's top layer. Escape, outside clicks and backdrop clicks close them. Focus returns to where it was before the overlay opened. It fires `ui-open`, and a `ui-close` event with `detail.source` that you can cancel to keep the overlay open (except for light dismiss of `popover="auto"`, which the browser has already done). In browsers without CSS anchor positioning it loads a small positioning fallback (567 B compressed) the first time an overlay opens.
- `PresenceController` waits for enter and exit transitions before reporting that an overlay has opened or closed. It does not wait when the user prefers reduced motion.
- `LocalizeController` and `registerTranslation()` (`@heliumui/core/localize`) supply built-in strings in the page's language. `lang` is read from the nearest `lang` attribute, also through shadow roots. They also provide cached `Intl` date, number and relative-time formatting and the text direction. `createPseudoTranslation()` builds an accented, about 40% longer pseudo-locale (`en-XA`) for finding clipped text.
- `announce(message, { politeness })` (`@heliumui/core/announce`) reads a message to screen-reader users through a polite or assertive live region.
- `ResizeController` reports size changes through a single `ResizeObserver` shared by the whole page.
- `HasSlotController` tells a component whether a slot has content, so it can skip empty wrappers.
- `focusRing(selector)` (`@heliumui/core/styles`) adds the token-based focus ring on `:focus-visible`, with a forced-colours fallback.
- `@heliumui/core/icons` provides internal glyphs (check, minus, close, chevrons, calendar, spinner) as inline SVG templates, with `glyphStyles` to mirror directional glyphs in right-to-left layouts.
