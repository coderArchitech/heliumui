---
status: accepted
date: 2026-12-13
tag: ui-skeleton
class: UiSkeleton
priority: P1
task: P2-31
size-tier: simple
---

# RFC-0045: `ui-skeleton`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Lists, cards and dashboards that load data show placeholders in the shape of the content, so the layout does not jump
when it arrives. PRD catalogue: "Text, block, circle; respects reduced motion". The TDD has no section for it; this RFC
is the API source.

Not for: a wait with no known layout (`ui-spinner`), progress of a known amount (`ui-progress`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `variant` | `variant` | `'text' \| 'block' \| 'circle'` | `'text'` | yes | Lines of text, a block (image, chart, card) or a circle (avatar). |
| `lines` | `lines` | `number` | `1` | yes | Number of text lines (`text` only); the last of several is 60% wide. Invalid values show one line. |

## Events

None.

## Slots

None.

## CSS parts, custom states and custom properties

No parts or custom states. Custom properties: `--ui-skeleton-color` (`--ui-color-border-subtle`), `--ui-skeleton-radius`
(`--ui-radius-sm` for lines, `--ui-radius-md` for blocks), `--ui-skeleton-size` (circle diameter, `--ui-space-8`).
Blocks are sized with ordinary CSS (`inline-size`, `block-size`; default block size `--ui-space-16`).

## Methods

None.

## Keyboard map

None: not focusable.

## Accessibility

The skeleton's content is `aria-hidden`; it has no role and no name. Placeholders carry no information, and a busy
indicator per skeleton would announce "Loading" many times. The app marks the loading region with `aria-busy="true"` and
a visually hidden "Loading …" text, or announces when content is ready. Forced colours: `GrayText` with
`forced-color-adjust: none`, so the shapes stay visible.

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple`. Core: `UiElement`. SSR: full.

## Built-in strings and formatting

None; no translation keys. Lines use logical sizes, so the short last line starts at the inline start (right in RTL).

## Motion

An opacity pulse (`calc(5 * --ui-motion-duration-slow)`, `--ui-motion-ease-standard`), so only `opacity` animates. Under
`prefers-reduced-motion: reduce` the animation is removed (the duration token is also 0 ms there).

## Alternatives considered

- **Shimmer gradient:** animates `background-position`, which TDD §9/§25 rule out (only `transform` and `opacity`).
- **`role="progressbar"` with a translated "Loading":** repeats per skeleton, and core `localize` has no budget for a key.
- **A `width`/`height` API:** CSS on the host already does this, and logical properties come for free.

## Open questions

- A `label` that turns one skeleton into the region's busy indicator, without a translation key.
- Whether visual baselines need the pulse paused (screenshots catch it mid-pulse; reduced-motion emulation removes it).
- Design: colour, radii, pulse timing.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
