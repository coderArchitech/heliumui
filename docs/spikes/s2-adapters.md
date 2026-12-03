# Spike S2: generated React, Angular and Vue adapters in the playgrounds

| | |
| --- | --- |
| Task | P0-06 (TDD §15, §28; open decisions in §29) |
| Date | 2026-12-02 |
| Outcome | **The generated adapters work in every playground, forms included, within the 0.3 kB per-component budget.** The React and Vue generators follow the TDD; the Angular proxy changes shape (a directive with a shared input helper) to fit the budget. One component bug and four follow-ups below. |

## Question

TDD §28 S2: generate React, Angular and Vue adapters for Button and Input (with forms) and run them in the playgrounds. Do the TDD §15 adapter shapes work in real apps (properties, events, form binding, change detection, SSR), and do they stay within PRD FR-FW-4 (≤ 0.3 kB per component, plus a shared runtime ≤ 1.5 kB per TDD §29 D1)?

## Setup

- **Generators** (P0-35..37): `heliumui-codegen --adapter react|angular|vue` reads `@heliumui/ui/custom-elements.json` and writes `packages/react/generated`, `packages/angular/src/generated`, `packages/vue/generated` ([adapters.md](../contributing/adapters.md)). All three pilots were generated, not only Button and Input: `ui-checkbox` adds the second `@model` signature (`checked change`), which Angular's and Vue's form bindings must handle differently from `value input`.
- **Playgrounds** (P0-43): one scenario, `/scenarios/pilot-form`, with `ui-input` (required email), `ui-checkbox` (required), a submit `ui-button`, a "Fill from code" button and a `disabled` button, in each framework's idiom ([e2e/README.md](../../e2e/README.md)).
- **Versions:** React 19.3.1 and 18.3.1 (Vite 8.3.8), Next.js 16.4.6 (Turbopack, its vendored React 19.3 canary), Angular 21.2.26 (zoneless and Zone.js 0.16), Vue 3.5.46 (Vite) and Nuxt 4.7.0 (SSR, Nitro 2.14), Lit 3.3, `@lit/react` 1.0.8. Chromium only (`PW_CHROMIUM_PATH=/opt/pw-browsers/chromium`); Firefox and WebKit were not available.
- **Size:** `scripts/adapter-size.ts` (part of `pnpm size`): Rolldown, minified, Brotli quality 11, framework, `@heliumui/ui`, Lit and `@lit/react` external. Angular's partial-compiled output is linked with the Angular linker first and `ngDevMode` folded to `false`, and classes with static members get the build optimizer's pure wrapper, as in an Angular CLI production build.

## Results

### Behaviour

`pnpm e2e` (Playwright 1.65.1): **92 passed, 20 skipped** (project-specific specs: SSR only on `next`/`nuxt`, CSP only on `html-cdn`), 0 failed, in all 8 projects. Each project runs:

| Check | react19 | react18 | next | angular | angular-zoneless | vue | nuxt | html-cdn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Properties from the framework (`disabled`, `type`, `label`, `required`) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Value binding both ways (`ui-input`) | ✔ controlled | ✔ controlled | ✔ controlled | ✔ `[formControl]` | ✔ `[formControl]` | ✔ `v-model` | ✔ `v-model` | listeners |
| Checked binding both ways (`ui-checkbox`) | ✔ controlled | ✔ controlled | ✔ controlled | ✔ `[(ngModel)]` | ✔ `[(ngModel)]` | ✔ `v-model` | ✔ `v-model` | listeners |
| No events for values set from code | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Error only after a submit attempt; invalid form not submitted | ✔ | ✔ | ✔ | ✔ (`ngNativeValidate`) | ✔ (`ngNativeValidate`) | ✔ | ✔ | ✔ |
| Native `FormData` on submit (`{"email":…,"terms":"on"}`) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| No console errors (hydration, CSP, Lit) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |

Type checks: React `expect-type` tests (`e.currentTarget` is `UiInput`, unknown props rejected), Angular `strictTemplates` in the playground build, and `vue-tsc` on the Vue playground, which rejects `<ui-button variant="nope">` and `v-model` of a boolean on `UiInput` (checked by planting both errors once).

Screenshots of the submitted pilot form in each playground were taken for review (not committed).

### Size (per component: marginal, Brotli)

| Adapter | Button | Checkbox | Input | Shared, once per app | Budget |
| --- | --- | --- | --- | --- | --- |
| React (`@lit/react`) | 24 B (alone 143 B) | 21 B (161 B) | 19 B (158 B) | 454 B (`createComponent`) | 300 B / 1.5 kB |
| Vue (wrappers for `@model` elements only) | (native) | 44 B (273 B) | 39 B (268 B) | none | 300 B / 1.5 kB |
| Angular, TDD sketch (component, one setter and transform per input) | 393 B* | 457 B* | 507 B* | | 300 B |
| Angular, shipped (directive + `proxyInputs`) | 71 B (251 B) | 66 B (287 B) | 98 B (316 B) | 738 B (`proxyInputs` + value accessors) | 300 B / 1.5 kB |

\* Measured alone (minus the shared import line) before the change. "Marginal" is what one more wrapper adds to a bundle that has the others (all minus all-but-one), which is how the budget is checked; "alone" is the wrapper bundled by itself, minus the shared helpers. With three similar wrappers Brotli shares a lot between them, so marginal figures will rise as components with more distinct APIs arrive; "alone" is the upper bound. Only the Angular `ui-input` proxy is over 300 B alone (316 B), and its marginal cost is 98 B.

## Findings

1. **React: the TDD shape works unchanged in React 18, 19 and Next.js.** `@lit/react` sets properties, so `value`/`checked` stay controlled on every render, and `on*` props attach listeners to the element. Typing events as `Event & { currentTarget: UiInput }` gives the TDD's `e.currentTarget.value` usage without casts.
   - **Next.js SSR renders bare tags** (`<ui-input></ui-input>`): `@lit/react` only passes element properties on the client unless `@lit-labs/ssr-react` is set up. `global.css` hides the tags and reserves their size until they upgrade, and hydration logs nothing. Real declarative-shadow-DOM SSR is TDD §18's job.
2. **Angular: the TDD sketch misses the budget; a directive with a shared input helper fits.** A component per element with a setter and a `booleanAttribute` transform per input costs 393–507 B per proxy. The shipped proxy:
   - is a `@Directive` with the element's tag as selector. Angular's compiler (`TcbDomSchemaCheckerOp`) and runtime (`validateElementIsKnown`) accept an element as soon as **any** directive matches it, so `CUSTOM_ELEMENTS_SCHEMA` is still not needed, and a directive needs no view or `<ng-content>`. The class keeps the TDD name (`UiInputComponent`).
   - lists its inputs once (`inputs`), and `proxyInputs()` defines one forwarding accessor per input. Attribute strings (`<ui-input required maxlength="20">`) are coerced from the Lit element's own `type: Boolean` / `type: Number` declarations, which replaces the per-input transforms. Input types come from the element through `ProxyInputs<…>`, so `strictTemplates` still checks them.
   - **Zone.js and zoneless both work** with `OnPush`: the value accessors' host listeners and template listeners schedule change detection in both modes.
   - **Angular adds `novalidate` to forms** (`FormsModule`/`ReactiveFormsModule`), which turns the components' native validation off: `ui-button` then submits invalid forms and no inline error shows. Apps add `ngNativeValidate` to keep it, or rely on Angular validators (which also run: `required` on `ui-input` matches Angular's `RequiredValidator`). Documented in adapters.md and the changeset.
   - **One FESM entry point registers every element.** `import '@heliumui/ui/<name>'` sits at the top of each proxy module, and ng-packagr bundles them into one file, so any import from `@heliumui/angular` defines and bundles all elements. The proxies themselves tree-shake. Fix: secondary entry points per component (`@heliumui/angular/input`).
   - **Version line:** built with Angular 21 because Angular 22 requires TypeScript 6.0 and the workspace is on 5.9. The partial declarations need linker 12/14, so Angular 17+ apps can link them, but neither 17 nor 22 ran here.
3. **Vue: the TDD wrapper works; raw tags need their own import.** `v-model` on `UiInput` and `UiCheckbox` binds `value` and `checked` the same way, other listeners still fire (`mergeProps`), and `GlobalComponents` gives typed templates for wrappers and raw tags. Elements without a wrapper (`ui-button`) are only defined if the app imports them (`import '@heliumui/ui/button'`): with `isCustomElement` nothing else does. Nuxt SSR renders the attributes (`label="Email"`); `.value`/`.checked` are skipped on the server and set on hydration, without warnings.
4. **Plain HTML under the strict CSP works.** The autoloader requests exactly `button.js`, `checkbox.js` and `input.js` once each; with `require-trusted-types-for 'script'; trusted-types lit-html` there is no violation report and no console error. No component creates a second Trusted Types policy today, so the playground's policy lists only `lit-html` (TDD §26 also lists an icons policy).
5. **Component bug (not adapter): the inline error is stale until the next update.** `FormAssociated` updates validity in `updated()`, after `render()` has read `showError`/`validationMessage`, and does not request another render. After a failed submit, checking the required box (or setting a value from code) leaves "Please check this box…" visible until the control blurs. The message then disappears, the layout shifts up, and a click on the next button lands between mousedown and mouseup on a different element and is lost (the submit "does nothing"). Seen in every framework and in plain HTML. `checkbox-form.spec.ts` keeps a `test.fail` that will flag the fix; the other specs submit with the keyboard. Fix in `@heliumui/core`: request one more update when the error text or `showError` changed after the validity sync (the runtime has about 40 B of budget left). **Fixed** (2026-12-03): `FormAssociated` re-renders synchronously when the shown error changes; the `test.fail` and the keyboard-submit workarounds are gone.
6. **Measurement method matters for Angular.** Measured as shipped (partial declarations, dev-mode metadata, static blocks that keep every class) the Angular package looks like 1.1 kB per proxy. Only after linking, folding `ngDevMode` and wrapping static classes as the CLI does are the numbers comparable to what an app ships. `scripts/adapter-size.ts` does all three.

## Recommendations and follow-ups

- Keep the generated adapters as shipped in P0-35..37; TDD §15 and adapters.md record the Angular deviation. PRD FR-FW-4 is checked by `pnpm size` in CI (`quality-gates`).
- ~~Fix finding 5 in `FormAssociated` before more form controls copy the pilots (P1 forms wave); then remove the `test.fail`.~~ Done.
- Angular: add secondary entry points per component; add an Angular 22 (TypeScript 6) and an Angular 17 job when the workspace moves to TypeScript 6 or gets a separate toolchain for it.
- React: decide whether Next.js should render the elements' shadow DOM on the server (`@lit-labs/ssr-react`, TDD §18) or keep client-only upgrade.
- Re-measure adapter sizes when components with distinct APIs (select, dialog) land; the marginal figures above are flattered by three similar pilots.
- Run the e2e suite in Firefox and WebKit (CI image) and with a screen reader for the forms flows; not possible in this container.
