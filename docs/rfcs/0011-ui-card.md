---
status: accepted
date: 2026-12-06
tag: ui-card
class: UiCard
priority: P0
task: P1-09
size-tier: simple
---

# RFC-0011: `ui-card`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Dashboards, settings overviews, plan pickers and search results group a title, some content and actions on one surface.
PRD catalogue: "Header, body, footer and media slots; clickable variant". The clickable variant is the common "the whole
card goes to the detail page" pattern, which apps get wrong (a `<div onclick>`, or a link wrapping buttons).

Not for: selecting one of several options (a future radio card), overlays (`ui-popover`, `ui-dialog`), or layout alone
(`ui-stack`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `href` | `href` | `string \| undefined` | – | yes | Makes the whole card a link to this URL, named by the header content. |

## Events

None. A card with `href` is a native link: it fires the native `click` and navigates.

## Slots

| Slot | Content |
| --- | --- |
| (default) | The body. |
| `media` | An image or video, edge to edge at the top. |
| `header` | The title, usually a heading. Names the link of a card with `href`. |
| `footer` | Actions and meta information. Stays clickable in a card with `href`. |

Each section's wrapper is hidden while its slot is empty (`HasSlotController`).

## CSS parts, custom states and custom properties

Parts: `header`, `body`, `footer`, and `control` (the native `<a>` of a card with `href`). The media wrapper has no part
(`media` is not in the part vocabulary); style the slotted media itself.

Custom properties: `--ui-card-bg`, `--ui-card-border-color`, `--ui-card-radius`, `--ui-card-padding`, `--ui-card-shadow`.
No custom states.

## Methods

None.

## Keyboard map

None of its own. With `href`, Tab reaches the native link (one tab stop for the card), Enter follows it; footer controls
are separate tab stops after it.

## Accessibility

No role on the host: a card is a visual grouping; apps that list cards wrap them in a list or `<article>` as the content
needs. With `href`, the header slot is wrapped in a native `<a part="control">` in the shadow root (the "block link"
pattern), so the link's name is the header text ("Enterprise plan, link"), not the whole card. The link's `::after` is
stretched over the card (the host is positioned), so a click anywhere follows the link, including middle-click and the
context menu, with no script. The footer is positioned after it and so stays on top: its controls remain clickable. The
focus ring is drawn on the stretched `::after`, around the whole card. Forced colours: `CanvasText` border, `LinkText`
link, `Highlight` ring. No ID reference crosses a shadow boundary.

Trade-off of the pattern: text in the body of a card with `href` cannot be selected with the pointer, and controls in the
body are covered. Put controls in the footer. A dev warning fires for `href` without header content (the link would have
no name).

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple`. Core: `UiElement`, `HasSlotController` (base runtime; nothing added to it). SSR: full; on the server every
section wrapper renders and the client hides empty ones.

## Built-in strings and formatting

None. Padding and media corners use logical properties.

## Alternatives considered

- A click handler on the host that forwards to the main link (Inclusive Components "cards"): keeps body text selectable,
  but needs script for modifier clicks and loses native middle-click and the context menu.
- A link wrapping the whole card: its name would be the whole card's text, and footer buttons would be nested in a link
  (invalid interactive nesting).
- A `media` part: the part vocabulary has no `media`; the wrapper only clips the corners.

## Open questions

- **Slot vocabulary.** `media` is not in the PRD's fixed slot vocabulary, but the PRD catalogue asks for a media slot.
  Decided: add `media` to the vocabulary (PRD "Component API standard" updated) rather than overloading `header`.
- No `variant` (outlined, elevated, filled) or `size`; the surface is set through the custom properties. Can be added
  without a breaking change.
- No `target`/`rel` for `href` (open in a new tab). `ui-link` has them with a translated "opens in a new tab"; can be added.
- A selectable card (radio/checkbox card) is a separate pattern, for Phase 2.
- Design: default shadow (`--ui-elevation-1`, `--ui-elevation-2` on hover for links), heading font (`--ui-font-heading-sm`)
  and padding (`--ui-space-inset-md`).
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
