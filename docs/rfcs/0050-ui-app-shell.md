---
status: accepted
date: 2026-12-15
tag: ui-app-shell
class: UiAppShell
priority: P1
task: P2-20
size-tier: medium
---

# RFC-0050: `ui-app-shell`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Every B2B application page has the same frame: a header with the product name, search and account menu, a side
navigation, the main content and sometimes a footer, plus a skip link and a collapsed navigation on small screens. Teams
rebuild it, and often get the landmarks and the skip link wrong. PRD catalogue: "Header, side nav, main and footer
regions; responsive collapse; skip link". TDD §8 names it without an API; this RFC is the API source.

Not for: layout inside a page (`ui-grid`, `ui-stack`), an overlay drawer (`ui-drawer`, P2-32), the navigation list itself
(`ui-side-nav`, P2-34, which goes in the `nav` slot).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `navLabel` | `nav-label` | `string` | `''` | yes | Name of the navigation landmark and of the button that shows it. Needed with navigation. |
| `skipLabel` | `skip-label` | `string` | `''` | yes | Skip link text; the link renders only when set. |
| `navOpen` | `nav-open` | `boolean` | `false` | yes | Navigation shown in the narrow layout; set from code without events. |

## Events

`ui-open` / `ui-close` (no detail, cancelable): the user showed or hid the navigation in the narrow layout (button, or
Escape inside the shown navigation). Not fired when `navOpen` is set from code. Same names and shape as `ui-details`.

## Slots

Default (main content), `header`, `nav`, `footer`. `nav` is outside the PRD slot vocabulary: no listed name fits a
navigation region. Slot plain content, not `<header>`, `<nav>`, `<main>` or `<footer>` elements (the shell renders the
landmarks).

## CSS parts, custom states and custom properties

Parts `header`, `nav` (outside the PRD part vocabulary, as the slot), `body` (the `<main>`), `footer`, `control` (the
navigation button). State `nav-open`. Custom properties `--ui-app-shell-nav-width` (16rem) and
`--ui-app-shell-min-height` (`100dvh`). Regions use surface tokens (raised header, sunken navigation) and subtle borders;
`CanvasText` borders in forced colours.

## Methods

None.

## Keyboard map

`appShellKeyboard`: Tab reaches the skip link first (visually hidden until focused), then the navigation button and the
content in DOM order; Enter on the skip link moves focus to `<main>` (`tabindex="-1"`, no ring: it is not a control);
Enter/Space on the navigation button toggles the navigation; Escape inside the shown navigation (narrow layout) hides it
and returns focus to the button.

## Accessibility

Landmarks in the shadow root, which the accessibility tree reads through the flat tree: `<header>` (banner), `<nav
aria-label>` (navigation), `<main>` (main), `<footer>` (contentinfo). The skip link is a real link whose click moves
focus to `<main>` (a fragment cannot reach an ID in a shadow root). The navigation button is a disclosure: native
`<button>`, `aria-expanded`, `aria-controls` (same shadow root), named by `nav-label`, decorative glyph. Empty regions
are `hidden`, so there are no empty landmarks. Development warnings without `skip-label`, and with navigation but no
`nav-label`. Visual order is DOM order; mirrors in RTL.

## Form association

None.

## Size, core modules and SSR

`@size medium` (1.87/4 kB): the frame, the collapsed layout, the button, Escape and the skip link do not fit the 1.5 kB
`simple` tier; `medium` is the tier of comparable interactive components (tabs, dialog). Core: `UiElement`,
`HasSlotController`. SSR: the layout is CSS only; the narrow layout comes from a container query on the host
(`container-type: inline-size`, 48rem), so it follows the shell's own width and renders correctly before hydration.

## Built-in strings and formatting

None. The skip link text and the navigation name come from attributes, because `@heliumui/core/localize` is at its
budget and adds no keys; a built-in "Skip to main content" is an open question.

## Alternatives considered

- **Narrow navigation as an overlay drawer:** needs modal focus handling (`ui-drawer`, not built yet); a disclosure
  above the content is simpler and keeps the page order. The drawer can replace it later.
- **Viewport media queries:** the shell is not always the full viewport (docs, embedded apps); the container query
  follows its own width.
- **Landmarks from the app's own elements:** easy to get wrong or duplicate; the shell owns them.

## Open questions

- A configurable collapse width (container queries cannot read custom properties; would need an attribute per width).
- Sticky header and a navigation that scrolls on its own.
- Built-in skip link text once localize has room.
- Design: region colours and borders, the 16rem navigation width.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes (landmarks through the shadow
  root, skip link) and Firefox/WebKit runs.
