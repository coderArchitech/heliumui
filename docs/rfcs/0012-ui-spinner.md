---
status: accepted
date: 2026-12-06
tag: ui-spinner
class: UiSpinner
priority: P0
task: P1-10
size-tier: simple
---

# RFC-0012: `ui-spinner`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

A wait of unknown length: a panel, table or page section loading, a background sync. PRD catalogue: "Sizes, accessible
label".

Not for: work with a known amount (`ui-progress`), a button's own action (`ui-button` `loading`, which draws the same
glyph inside the button), or skeleton screens.

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | Spinner size, from `--ui-icon-size-sm/md/lg`. |
| `label` | `label` | `string \| undefined` | – | yes | What screen readers hear; defaults to the translated "Loading". |

## Events

None.

## Slots

None. No `label` slot: the label is never shown, so rich content has no use (same decision as `ui-badge`, RFC-0007).

## CSS parts, custom states and custom properties

No parts or states. Custom properties: `--ui-spinner-color` (default `currentColor`), `--ui-spinner-size` (overrides
`size`).

## Methods

None.

## Keyboard map

None: not focusable.

## Accessibility

`role="progressbar"` without `aria-valuenow` (an indeterminate progress bar) on a wrapper in the shadow root, named with
`aria-label` (`label`, or the `loading` translation key, "Loading"). The glyph is the core `spinner()` template
(`aria-hidden`). The animation comes from `glyphStyles`: 0.8 s per turn, 2 s under `prefers-reduced-motion` (still moving,
so the wait stays visible; the motion tokens drop to 0 ms there, which would freeze it). Forced colours: `CanvasText`.

A spinner appearing is not announced by itself (it is not a live region). Apps mark the loading region `aria-busy="true"`
and announce the outcome with `announce()` when it matters.

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple`. Core: `UiElement`, the `spinner` glyph and `glyphStyles` (base runtime, already used by `ui-button`;
nothing added), `LocalizeController` (separate 1.5 kB entry, created only when no `label` is set). SSR: full; the server
renders the English name and the client re-renders it in the page language.

## Built-in strings and formatting

`loading` (existing key, "Loading"). The arc rotates the same way in RTL; a spinner has no reading direction.

## Alternatives considered

- `role="status"` with visually hidden text: a live region that is inserted with its content is not reliably announced,
  and repeated spinners would chatter.
- `role="img"`: does not convey "busy".
- A `delay` before showing (to avoid a flash for fast loads): left to the app for now.

## Open questions

- A `delay` attribute, and a decorative mode (no role) for spinners next to visible text such as "Syncing…".
- A track behind the arc (design).
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
