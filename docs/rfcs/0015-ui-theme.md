---
status: accepted
date: 2026-12-06
tag: ui-theme
class: UiTheme
priority: P0
task: P1-13
size-tier: simple
---

# RFC-0015: `ui-theme`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

FR-THEME-4: change theme, brand or density at runtime and scope them to a subtree, for example a dark navigation rail in a
light app, a compact data panel in a comfortable page, or a tenant's brand preview inside an admin screen. PRD catalogue:
"Theme, density and brand for a subtree". The token CSS already selects on `data-ui-theme`, `data-ui-density` and
`data-ui-brand` (TDD §6); the element gives frameworks a typed, bindable way to set them.

Not for: the page-wide theme (set the attributes on `<html>`), or creating brand CSS (`createBrandTheme()` /
`adoptTheme()` in `@heliumui/tokens/brand`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `theme` | `data-ui-theme` | `'light' \| 'dark' \| 'high-contrast' \| undefined` | – | yes | Colour theme; unset inherits. |
| `density` | `data-ui-density` | `'compact' \| 'comfortable' \| 'spacious' \| undefined` | – | yes | Density; unset inherits. |
| `brand` | `data-ui-brand` | `string \| undefined` | – | yes | Id of an adopted brand theme; unset inherits. |

The attributes are the token selectors themselves (TDD §6 sketch), so HTML and server-rendered markup are themed before
the element is defined. `brand` is new relative to the TDD's sketch, which showed only `theme` and `density`.

## Events

None.

## Slots

| Slot | Content |
| --- | --- |
| (default) | The content to theme. |

## CSS parts, custom states and custom properties

None. The element has no box (`display: contents`).

## Methods

None.

## Keyboard map

None: not focusable, no semantics.

## Accessibility

No role and no box: the content keeps its own semantics and layout. Themes come from the tokens, whose text and UI pairs
the contrast check verifies (FR-THEME-5), and brand themes assert their on-colour contrast. A scope paints no background,
so the app gives the content a surface from the same scope (`background: var(--ui-color-surface-default)`); otherwise
text may sit on the outer theme's background.

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple`. Core: `UiElement` only (nothing added to the base runtime). SSR: full when the `data-ui-*` attributes are
in the markup. Framework wrappers that set the `theme` property (React, Angular inputs) theme the content only after the
element upgrades on the client, so server-rendered apps pass the `data-ui-*` attributes instead.

`@reserve display: contents; visibility: visible` overrides the generated `:not(:defined)` hiding in `global.css`: the
attributes already theme the subtree, so hiding everything inside until upgrade would only delay the page.

## Built-in strings and formatting

None. Direction (`dir`) and language (`lang`) are separate attributes and are not part of the scope.

## Alternatives considered

- `theme`, `density` and `brand` attributes reflected to `data-ui-*` too: two attributes per value, and nothing themed
  before upgrade. A dev warning now flags `theme`, `density` or `brand` attributes, which are ignored.
- Painting a surface (`display: block` with a background): changes layout, and many scopes (a single button) should not
  paint. Could come as an opt-in.

## Open questions

- An `auto` theme for a nested scope (follow `prefers-color-scheme` inside a forced outer theme) needs token CSS support.
- An opt-in `surface` that paints `--ui-color-surface-default` and sets the text colour.
- `@status experimental` until design and accessibility sign-off and Firefox/WebKit runs.
