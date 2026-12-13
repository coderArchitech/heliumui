---
status: accepted
date: 2026-12-13
tag: ui-empty-state
class: UiEmptyState
priority: P1
task: P2-27
size-tier: simple
---

# RFC-0044: `ui-empty-state`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Tables with no rows, searches with no results, a new account with no projects: each needs a consistent message and a
way forward. PRD catalogue: "Icon, message, actions". The TDD has no section for it; this RFC is the API source.

Not for: errors (`ui-alert`), loading (`ui-skeleton`, `ui-spinner`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string \| undefined` | – | yes | The title as plain text ("No invoices yet"). |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | `sm` in a table or panel, `md` for a section, `lg` for a page. |

## Events

None. Actions are the app's own buttons and links.

## Slots

| Slot | Content |
| --- | --- |
| default | The message. |
| `label` | The title, usually a heading (`<h2 slot="label">`); wins over `label`. |
| `icon` | An icon or illustration (decorative unless it has its own name). |
| `actions` | Buttons and links that resolve the empty state. |

## CSS parts, custom states and custom properties

Parts: `icon`, `label`, `body` (message), `footer` (actions; `actions` is a slot name but not in the part list). Each is
hidden when empty. No custom states.

Custom properties: `--ui-empty-state-icon-size` (`--ui-space-8`/`-12`/`-16` by size), `--ui-empty-state-icon-color`
(`--ui-color-text-muted`), `--ui-empty-state-max-width` (`32rem`).

## Methods

None.

## Keyboard map

None: the empty state is not focusable; slotted actions keep their own focus.

## Accessibility

Static content in reading order: icon, title, message, actions. The `label` attribute renders plain text, because the
right heading level depends on the page; a slotted `<h2 slot="label">` (or any level) keeps its heading role and appears
in the outline. No live region: an empty state usually replaces content the user asked for, and the app announces search
results where needed (`announce()` from `@heliumui/core/announce`). No role, no ID references. Forced colours: icon and
message in `CanvasText`.

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple`. Core: `UiElement`, `HasSlotController` (base runtime). SSR: full; empty sections are pruned on the
client.

## Built-in strings and formatting

None; no translation keys. Logical layout and `text-align: center`, so it needs no mirroring.

## Alternatives considered

- **`heading-level` attribute rendering `role="heading"` with `aria-level`:** another prop for what a slotted heading
  already does natively; can be added later without a breaking change.
- **`role="status"` on the host:** would announce every empty table on page load.
- **Built-in illustrations:** product-specific and heavy; the `icon` slot takes any icon or image.

## Open questions

- `heading-level` (see above), and whether `size="lg"` should imply a page heading.
- Design: icon sizes, title fonts, padding, maximum line length.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
