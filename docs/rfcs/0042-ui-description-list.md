---
status: accepted
date: 2026-12-13
tag: ui-description-list
class: UiDescriptionList
priority: P1
task: P2-25
size-tier: simple
---

# RFC-0042: `ui-description-list`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Detail pages and side panels show records as key-value pairs: an invoice's number, customer and status; a user's
email and role. PRD catalogue: "Key-value pairs, horizontal or vertical". The TDD has no section for it; this RFC is the
API source.

Not for: tabular data with several records (`ui-table`), editable forms (`ui-field`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `orientation` | `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | yes | Details beside (`horizontal`) or under (`vertical`) their term. |

## Events

None.

## Slots

| Slot | Content |
| --- | --- |
| default | `<dt>` terms and `<dd>` details, as in a native `<dl>`. A term can have several details. |

## CSS parts, custom states and custom properties

No parts (the slotted `<dt>`/`<dd>` are the consumer's own elements and can be styled directly). No custom states.

Custom properties: `--ui-description-list-term-width` (`fit-content(40%)`), `--ui-description-list-gap`
(`--ui-space-gap-md`), `--ui-description-list-term-color` (`--ui-color-text-muted`).

## Methods

None.

## Keyboard map

None: not focusable.

## Accessibility

A native `<dl>` in the shadow root wraps the default slot, and the slotted `<dt>`/`<dd>` keep their `term` and
`definition` roles: the accessibility tree follows the flat tree, so the list structure is the same as a plain `<dl>`.
No roles are set through `ElementInternals` and no ID reference crosses a shadow boundary. Terms are muted label text,
in `CanvasText` under forced colours.

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple`. Core: `UiElement`. SSR: full (the template is static).

## Built-in strings and formatting

None. The grid uses logical placement, so terms sit on the right in RTL.

## Alternatives considered

- **Data property (`items = [{ term, details }]`):** loses rich content (links, badges) and does not work without
  JavaScript.
- **Item elements (`ui-description-item`):** a second element for what HTML already has.
- **`<div>` wrappers around each pair** (allowed in HTML): `::slotted()` cannot reach the `<dt>`/`<dd>` inside a wrapper,
  so they would keep the browser's `dd` indent. Only direct `<dt>`/`<dd>` children are supported, and a dev warning names
  any other child.

## Open questions

- Several columns of pairs (a grid of "term over details" cells), dividers between rows, and a `size`/density option.
- Whether a horizontal list should stack automatically in narrow containers (container query); today the app chooses
  `vertical`.
- Design: muted label font for terms, column gap `--ui-space-gap-lg`, term column up to 40% of the width.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
