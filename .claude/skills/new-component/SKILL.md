---
name: new-component
description: Scaffold and implement a new ui-* web component (Lit 3 + TypeScript) following the library's reference pattern — class, styles, define.ts, tests, stories and docs. Use when asked to add, create, build or scaffold a component (e.g. "add ui-tooltip", "build the select", "create a switch component"), or to bring an existing component up to the reference pattern.
---

# New component

Builds a component exactly the way the TDD's reference implementations (`ui-button`, `ui-input`) do. Source of truth:

- `wiki/TDD Lightweight Framework-Agnostic Component Library.md` — §5 (layout), §7 (core runtime), §8 (component pattern), §9 (styling), §10 (forms), §11 (overlays), §12 (accessibility), §25 (performance)
- `wiki/PRD Lightweight Framework-Agnostic Component Library.md` — "Component API standard" and "Definition of Done"

When this file and the TDD disagree, the TDD wins; re-read the relevant section before writing code for anything non-trivial (forms, overlays, composites). `@acme` is a placeholder npm scope — use whatever scope the repo's `package.json` files actually use.

## 0. Before writing code

1. Get the API: props, events, slots, parts, CSS custom properties, keyboard map, size tier (`simple` | `medium` | `complex`). If there is an RFC/issue, follow it. If not, propose one in a short table and confirm with the user before building anything bigger than a primitive.
2. Classify the component — it decides where semantics live (TDD §12):

| Type | Semantics live in | Examples |
| --- | --- | --- |
| Single native control | Native element inside the shadow root, with label/hint/error in the same root; `delegatesFocus: true` | button, input, checkbox, switch, slider |
| Composite, light-DOM items | Host and each child set `internals.role`; ID references among light-DOM siblings; `RovingTabindexController` | tabs, menu, radio group, accordion, tree |
| Composite, data-driven items | Items rendered inside the component's own shadow root from a data property; `aria-activedescendant` | combobox, data grid, calendar |
| Overlay | Native `<dialog>` or `[popover]` in the shadow root, content slotted; `OverlayController` | dialog, popover, drawer, tooltip |

3. Check which core modules already exist in `packages/core/src` (`FormAssociated`, `HasSlotController`, `RovingTabindexController`, `TypeaheadController`, `OverlayController`, `PresenceController`, `LocalizeController`, `announce`, `define`, `icons/*`). Reuse them; never re-implement their behaviour inside a component. If one you need doesn't exist yet, tell the user — it belongs in `@acme/ui-core`, not in the component.

## 1. Scaffold

Run `pnpm new:component <name>` if the plop generator exists. Otherwise create by hand:

```text
packages/components/src/<name>/
  <name>.ts           class Ui<Name> — no side effects
  <name>.styles.ts    css`` styles (default export)
  define.ts           registers <ui-<name>>, augments HTMLElementTagNameMap
  <name>.test.ts      Vitest browser tests      → use the `unit-tests` skill
  <name>.stories.ts   Storybook stories          → use the `storybook-stories` skill
apps/docs/docs/<name>.mdx   docs page (overview, playground, variants, framework tabs,
                            API tables, accessibility, do/don't, related, changelog)
```

Also add: the package `exports` entry, and the size-limit entry derived from `@size`.

## 2. Class file rules

Copy the shape of `ui-button` / `ui-input` (TDD §8):

```ts
/**
 * One-sentence summary of what it does.
 *
 * @tag ui-<name>
 * @status experimental
 * @size simple
 * @slot - Main content.
 * @slot prefix - ...
 * @csspart control - The native <...>.
 * @cssprop --ui-<name>-radius - Corner radius.
 * @fires ui-open - ...            (non-form events)
 * @event input / @event change    (form controls)
 * @model value input              (form controls: drives Vue v-model / Angular CVA)
 */
export class Ui<Name> extends UiElement {            // or FormAssociated(UiElement)
  static styles = [UiElement.baseStyles, styles];
  static shadowRootOptions = { ...UiElement.shadowRootOptions, delegatesFocus: true }; // single control only
  @property({ reflect: true }) size: 'sm' | 'md' | 'lg' = 'md';
  ...
}
```

Non-negotiables (PRD API standard + TDD):

- **Naming:** tag `ui-<name>`, class `Ui<Name>`, files `<name>.ts` / `.styles.ts` / `.test.ts` / `.stories.ts`.
- **Props:** primitives reflect to attributes; arrays/objects are properties only (`attribute: false`). Booleans follow HTML (present = true). Reuse shared names: `size` (`sm|md|lg`), `variant`, `disabled`, `readonly`, `required`, `loading`, `name`, `value`, `label`, `placeholder`.
- **Events:** form controls fire native-style `input`/`change` (re-dispatch `change` from the host — native `change` is not composed). Everything else is `ui-` prefixed and sent with `this.emit()` (bubbles + composed, typed `detail`, `cancelable` when there's a default to prevent). **Fire only on user interaction, never on programmatic property changes.**
- **Slots:** default slot + fixed vocabulary only: `prefix`, `suffix`, `label`, `hint`, `error`, `header`, `footer`, `actions`, `icon`. Don't render wrappers for empty named slots (`HasSlotController`).
- **Parts:** only from `control`, `label`, `field`, `prefix`, `suffix`, `hint`, `error`, `panel`, `header`, `body`, `footer`, `icon`.
- **No nested custom elements in templates.** Never render `<ui-icon>`, `<ui-spinner>` etc. inside a shadow root — use template functions from `@acme/ui-core/icons` and shared template helpers.
- **Labels:** every labelled component takes a `label` attribute *and* a `label` slot, rendered in its own shadow root. Icon-only controls require `label` and `this.warn()` when missing.
- **Keyboard (composites):** export the key map as data (`export const <name>Keyboard = [...] as const satisfies KeyboardMap`) and drive the implementation from it.
- **State styling:** expose internal states with `internals.states` (`:state(open)`, `:state(checked)`, `:state(user-invalid)`), not classes.
- **Performance:** derive state in `willUpdate`, never read layout in `render`/`willUpdate`; add document/window listeners only while open/active and remove them in `disconnectedCallback`/`hostDisconnected`; create heavy controllers lazily.
- **SSR:** no `window`/`document` access at import time.
- **Dev warnings** only through `this.warn()` (stripped in production).
- **No new runtime dependencies.** `lit` is the only one.

## 3. Forms (input-type components)

Extend `FormAssociated(UiElement)` (TDD §10). Provide `validationTarget` via `@query`, call `this.setUserValue()` from input handlers, call `markTouched` on blur, and render the error in `part="error"` with `aria-live="polite"`, gated by `this.showError`. Override `formValue()` for non-string values (see the "Form value by component" table in §10).

## 4. Overlays

Follow TDD §11: Popover API (`auto` for menus/popovers/listboxes, `manual` for tooltips/toasts) or `<dialog>.showModal()`; anchor and panel in the same shadow root (`anchor-name: --ui-anchor`); `OverlayController` for show/hide/focus return/`ui-open`/`ui-close`; `PresenceController` for exit animations. No portals, no z-index.

## 5. Styles file

```ts
import { css } from 'lit';
import { focusRing } from '@acme/ui-core/styles';
export default css`...`;
```

- Tokens only: `var(--ui-<component>-<prop>, var(--ui-<semantic-token>))`. No hex/rgb/named colours, no literal colour fallbacks.
- Private working vars start with `--_` (`--_bg`); public hooks are `--ui-<name>-*` and must be documented with `@cssprop`.
- Logical properties only (`padding-inline`, `inset-inline-start`, `min-block-size`).
- Variants/sizes via `:host([variant='danger'])`; states via `:host(:state(open))`.
- Focus ring via `focusRing()` on `:focus-visible` only.
- Include a `@media (forced-colors: active)` block using system colours.
- Interactive targets ≥ 24×24 px. Motion durations from tokens; animate only `transform`/`opacity`.
- `!important` only in `:host([hidden])` (already in `baseStyles`).

## 6. define.ts

```ts
import { define } from '@acme/ui-core/define';
import { Ui<Name> } from './<name>.js';
export * from './<name>.js';
define('ui-<name>', Ui<Name>);
declare global { interface HTMLElementTagNameMap { 'ui-<name>': Ui<Name> } }
```

## 7. Finish

1. Write tests with the `unit-tests` skill and stories with the `storybook-stories` skill. If the component has a form binding or overlay flow, add a playground scenario with the `playwright-e2e` skill.
2. Run what exists: `pnpm build`, `pnpm codegen` (regenerates manifest + adapters), `pnpm lint`, `pnpm test`, `pnpm size`. Report any command that is missing or fails — don't claim it passed.
3. Add a changeset (`pnpm changeset`) written for consumers.
4. Run the `component-review` skill on your own work and fix what it finds before handing back.
