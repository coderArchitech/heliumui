---
status: accepted
date: 2026-12-09
tag: ui-accordion
class: UiAccordion
priority: P0
task: P1-28
size-tier: simple
---

# RFC-0029: `ui-accordion` and `ui-details`

## Problem and use cases

Secondary content behind a summary line (shipping terms, advanced options, FAQ answers), alone or as a stack of
sections. PRD: "Single or multiple open; built on native `<details>` where possible". TDD §12 lists the accordion as a
composite with light-DOM items.

Not for: peer views with a visible strip (`ui-tabs`), content people need to finish their task (show it), menus.

## Properties and attributes

`ui-details`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Summary text and accessible name (or the `label` slot). |
| `open` | `open` | `boolean` | `false` | yes | Whether the content is shown. |
| `disabled` | `disabled` | `boolean` | `false` | yes | The summary does not toggle; stays focusable with `aria-disabled`. |

`ui-accordion`: `multiple` (`boolean`, reflects, default `false`): several items may be open; `items` (read-only,
`UiDetails[]`).

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-open` (details) | The user opens it (click, Enter, Space on the summary) | – | yes: stays closed |
| `ui-close` (details) | The user closes it | – | yes: stays open |

Not fired when `open` is set from code, when find-in-page opens it, or when an accordion closes an item because another
opened. The accordion fires no events of its own.

## Slots

Details: default (content), `label`, `suffix`. Accordion: default (`ui-details` items).

## CSS parts, custom states and custom properties

Details: parts `header` (the `<summary>`), `label`, `icon` (chevron), `body`; state `:state(open)`;
`--ui-details-padding`. Accordion: `--ui-accordion-border-color`.

## Methods

Details `focus()` focuses the summary (`delegatesFocus`).

## Keyboard map

`accordionKeyboard` ([APG accordion](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/)):

| Key | Action |
| --- | --- |
| Enter, Space | Toggle the focused item (native `<summary>`) |
| ArrowDown / ArrowUp | Next / previous summary, wrapping, disabled items skipped |
| Home / End | First / last summary |

Every summary stays in the tab order (no roving tabindex, as APG). Keys from inside an item's content are ignored.

## Accessibility

Single native control per item (TDD §12): `<details>` and `<summary>` in the `ui-details` shadow root, the label,
suffix and chevron inside the summary, so its name and expanded state are native. The accordion host has no role, as in
APG. No ID references at all.

## Form association

Not a form control.

## Size, core modules and SSR

`simple` (details 1.15 kB, accordion 0.81 kB, each under 1.5 kB). Core: `UiElement` only. The chevron is drawn inline
(the core `chevronDown` glyph is not in the base runtime, which has 20 B left). SSR level: Full.
`@heliumui/ui/accordion` imports `@heliumui/ui/details` to define the items.

## Built-in strings and formatting

None. The chevron sits at the inline end and needs no mirroring.

## Alternatives considered

- **A `<button aria-expanded>` inside a heading** (APG markup): loses native find-in-page (`hidden="until-found"`
  needs extra code) and the PRD asks for native `<details>`.
- **The native `name` attribute for exclusive groups**: it only groups `<details>` in one tree, and each item has its
  own shadow root, so the accordion closes the others itself.
- **`ui-accordion-item` as a separate element**: `ui-details` already is the item.

## Open questions

- Decided (autonomous run): the summary is not a heading; there is no `heading-level` prop (a `<summary>` must be the
  first child of `<details>` and cannot sit in a heading). Pages wrap the accordion in a section with a heading.
- Decided: in single mode, opening an item from code also closes the others (last opened wins).
- Decided: Playwright and Testing Library have no role for `<summary>`; tests check the native elements.
- Open: an open/close height animation (needs `interpolate-size` or `::details-content`, not in every engine yet).
