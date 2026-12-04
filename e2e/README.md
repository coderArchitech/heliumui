# Cross-framework e2e

Playwright specs that run against every playground build (TDD §15, §21). Setup and commands: [docs/contributing/testing.md](../docs/contributing/testing.md#cross-framework-e2e-playwright).

## The scenario contract

Every playground renders the same scenario at the same route with the same accessible names and test IDs, so one spec covers every framework. A scenario missing from one playground is incomplete.

### `/scenarios/pilot-form`

The pilot components in a native `<form data-testid="pilot-form">`, bound with each framework's own idiom and the generated adapter:

| Element | Name | Binding |
| --- | --- | --- |
| `ui-input` (`type="email"`, `name="email"`, `required`, `clearable`, hint) | textbox "Email" | React controlled `Input` (`value` + `onInput`), Angular `[formControl]`, Vue `v-model` on `UiInput`, HTML listeners |
| `ui-checkbox` (`name="terms"`, `required`) | checkbox "Accept terms" | React controlled `Checkbox` (`checked` + `onChange`), Angular `[(ngModel)]`, Vue `v-model` on `UiCheckbox`, HTML listeners |
| `ui-button type="submit" variant="primary"` | button "Submit" | click handler counts clicks |
| `ui-button type="button"` | button "Fill from code" | sets email to `ada@example.com` and terms to checked from code (no events expected) |
| `ui-button type="button"` with `disabled` set by the framework | button "Disabled" | property binding |

Outputs (`<output data-testid="…">`):

| Test ID | Shows |
| --- | --- |
| `framework` | Framework and version (`React 19.3.1`, `Angular 21.2.26 (zoneless)`, …) |
| `email-value`, `terms-value` | The framework state bound to the controls |
| `click-count` | Submit button clicks |
| `event-log` | `input:email`, `change:email`, `change:terms`, space-separated, in order, from user interaction only |
| `form-result` | `JSON.stringify(Object.fromEntries(new FormData(form)))` on submit (`preventDefault`), for example `{"email":"ada@example.com","terms":"on"}` |

Angular forms get `ngNativeValidate`, so all playgrounds keep the components' native validation (Angular adds `novalidate` otherwise).

### `/scenarios/icons` (`html-cdn` only)

`ui-icon` from the CDN under the strict CSP: `save` (decorative), `mail` (img "Email"), `warning` (img "Warning"), and `download` in a `ui-button` prefix. The CDN resolver loads `cdn/icons/<name>.svg`; parsing goes through the `heliumui-icons` Trusted Types policy.

## Specs

| Spec | Covers |
| --- | --- |
| `button.spec.ts` | Properties from the framework, click events, validate-then-submit, FormData |
| `input-form.spec.ts` | Value binding both ways, no events for values set from code, error after a submit attempt, Escape to clear |
| `checkbox-form.spec.ts` | Checked binding both ways, no events from code, required blocks submit, error clears while focused (no blur) |
| `ssr.spec.ts` | `next` and `nuxt`: server HTML contains the tags, hydration without console errors |
| `csp.spec.ts` | `html-cdn`: autoloader requests each used component once; the CSP header is sent and no violation is reported; CDN icons render through the `heliumui-icons` policy, one request per name |

The shared fixture (`fixtures.ts`) fails any test that logs a console error or throws, which catches hydration mismatches and CSP violations in every project.
