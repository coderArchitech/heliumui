---
status: accepted
date: 2026-12-04
tag: ui-icon
class: UiIcon
priority: P0
task: P1-02
size-tier: simple
---

# RFC-0001: `ui-icon`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

B2B screens use icons everywhere: status in tables (warning, success), actions in toolbars and buttons (save, download,
edit), navigation (chevrons, arrows) and file types. Apps need one way to draw them that is tree-shakable (only the icons
an app uses reach its bundle), follows the text size and colour, mirrors directional icons in RTL, and is safe under a
strict CSP with Trusted Types, including icons loaded at run time.

Not for: interactive icons (use `ui-icon-button`, which requires a `label`), illustrations or images (use `<img>`), and
the glyphs components draw internally (`@heliumui/core/icons` template functions; components never nest `ui-icon`).

Closest alternative: an `<img src="…svg">`, which cannot follow `currentColor`, or pasting SVG markup into the page,
which bypasses sanitising and Trusted Types.

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `name` | `name` | `string \| undefined` | – | yes | Name of a registered icon, or one the icon resolver can load. |
| `label` | `label` | `string \| undefined` | – | yes | Accessible name. With a label the icon is an image; without one it is decorative and hidden. |
| `src` | `src` | `string \| undefined` | – | yes | URL of an SVG file to load instead of `name`. Sanitised before it renders. |

Module exports from `@heliumui/ui/icon` (and `@heliumui/ui/icon/class`):

| Export | Signature | Description |
| --- | --- | --- |
| `registerIcons` | `(icons: Record<string, string>) => void` | Adds or replaces icons by name; icons already on the page update. |
| `setIconResolver` | `(fn: IconResolver \| null) => void` | Loader for names not in the registry; results cached per name, failures retried. |
| `IconResolver` | `(name: string) => Promise<string>` | Type of the resolver. |
| `ICON_POLICY` | `'heliumui-icons'` | Name of the Trusted Types policy, for CSP headers. |

Resolution order (TDD §16): `src` when set; otherwise the registry, then the resolver; otherwise nothing renders and dev
builds warn with the missing name. The CDN build (`cdn/components/icon.js`) sets a resolver that loads
`cdn/icons/<name>.svg` from the same release.

## Events

None. Loading is not a user interaction, so `ui-icon` fires no events (PRD "Events": user interaction only).

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| – | – | – | – |

## Slots

None. The icon comes from `name` or `src`.

| Slot | Content |
| --- | --- |
| – | – |

## CSS parts, custom states and custom properties

- Parts: none. The host is the icon; style it with `color`, `font-size` and `--ui-icon-size`.
- Custom states: none.
- `--ui-icon-size`: width and height, default `1em` (follows `font-size`).
- Colour follows `currentColor`. Icons with `data-flip` (from `flip: true` in `icons.json`) mirror under `:dir(rtl)`.

## Methods

None.

## Keyboard map

Not focusable; no keyboard interaction. No keyboard map is exported.

| Key | Action |
| --- | --- |
| – | – |

## Accessibility

- Pattern: an image (`role="img"`) when labelled, otherwise decorative.
- Semantics placement (TDD §12): inside the shadow root. A wrapper `<span>` carries `role="img"` and `aria-label` when
  `label` is set, or `aria-hidden="true"` when it is not. The `<svg>` itself is always `aria-hidden`.
- Labelling: the `label` attribute only (no `label` slot; see open questions).
- No ID references, inside or across shadow roots. Not focusable.
- Consumers: label an icon only when it alone carries meaning; an icon next to text that says the same stays decorative.
  Icon-only actions use `ui-icon-button`.
- Forced colours: the SVG draws with `currentColor`, which maps to the system text colour.

## Form association

Not a form control.

## Size, core modules and SSR

- `@size simple` (1.5 kB brotli incremental, measured 1.47 kB including the registry and sanitiser).
- Core modules: `UiElement` only. The registry, resolver and sanitiser live in `packages/components/src/icon/`
  (`registry.ts`, `sanitize.ts`), because TDD §16 exports `registerIcons` from `@acme/ui/icon` and nothing else uses them;
  `@heliumui/core` and its ADR-013 budgets are unchanged.
- SSR: safe to import (no DOM access at import time). On the server the host renders an empty wrapper (no `DOMParser`);
  the icon appears on hydration.

## Built-in strings and formatting

None. `label` is the consumer's translated text. RTL mirroring is CSS (`:host(:dir(rtl)) svg[data-flip]`).

## Alternatives considered

- **Sanitise only fetched SVG** (TDD §26 wording): registry strings come from the build-time-checked icon package, but
  apps can register any string. Sanitising every string once per distinct string costs one parse and makes the policy's
  promise unconditional.
- **`<template>` cache and `innerHTML`** (TDD §16 wording): would put markup into a live document through a TrustedHTML
  sink. Instead the string goes through the private `heliumui-icons` policy into an inert `DOMParser` document, is
  filtered, and the cleaned `<svg>` element is adopted with `importNode` and cloned per instance. No HTML sink is used.
- **Semantics on the host with `ElementInternals`** (`internals.role = 'img'`): works in browsers but is not seen by
  Playwright's role queries and some older assistive technology paths; the shadow-root wrapper is reliable everywhere.
- **`ui-load` / `ui-error` events**: rejected by the user-interaction-only event rule; a dev warning covers missing icons.

## Open questions

- **No `label` slot.** The PRD asks every labelled component for a `label` attribute and slot. An icon's name is plain
  text with nothing visible to slot, so only the attribute is provided. Accepted for this RFC; revisit if a use case
  appears.
- **Size.** TDD §16 estimates "about 1 KB"; with the sanitiser and registry it is 1.47 kB, inside the 1.5 kB `simple`
  budget with ~30 B headroom.
- **Duplicate policy.** If two copies of the library load and the CSP lacks `'allow-duplicates'`, the second copy cannot
  create `heliumui-icons` and its icons render nothing (dev builds warn). The version registry (TDD §13) already warns
  about two copies.
- **Icon set.** The open-source source set for `@heliumui/icons` (TDD §29) still needs Design's choice and sign-off;
  48 outline icons ship today.
