---
status: accepted
date: 2026-12-07
tag: ui-tabs
class: UiTabs
priority: P0
task: P1-27
size-tier: medium
---

# RFC-0028: `ui-tabs`, `ui-tab` and `ui-tab-panel`

## Problem and use cases

Split one page's content into peer sections that people switch between in place ("General, Billing, Team" in
settings; "Overview, Activity, Files" on a record). PRD: "Automatic or manual activation, overflow scrolling, lazy
panels". TDD §20: light-DOM `ui-tab` and `ui-tab-panel` siblings, IDs generated if missing, roving tabindex across tabs,
`activation="manual"`, `aria-controls` and `aria-labelledby` between light-DOM siblings in one tree; TDD §12 (composite
with light-DOM items); TDD §7 (`RovingTabindexController`, `ResizeController` for overflow).

Not for: separate pages with their own URL (links, side navigation), steps of a process (stepper), several sections open
at once (`ui-accordion`), a form value (`ui-radio-group`).

## Properties and attributes

`ui-tabs`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `value` | `string` | `''` | yes | The selected tab's `value` (its index as a string when it has none). Empty or unknown selects the first enabled tab and is replaced with its value. |
| `label` | `label` | `string` | `''` | yes | Accessible name of the tab list, not shown (the `label` slot shows one). |
| `activation` | `activation` | `'automatic' \| 'manual'` | `'automatic'` | yes | Whether the arrow keys select the tab they focus. |
| `orientation` | `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | yes | Strip above or beside the panels; decides the arrow keys. |
| `tabs`, `panels` | – | `UiTab[]`, `UiTabPanel[]` | – | read-only | The children, in order. |

`ui-tab`: `value` (`string`, reflects; pairs with the panel of the same `value`, else by position), `disabled`
(`boolean`, reflects; arrow keys skip it), `selected` (`boolean`, property only, set by the tabs element).

`ui-tab-panel`: `value` (`string`, reflects).

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-change` (tabs) | The user selects another tab: click; arrow keys, Home, End with automatic activation; Enter or Space with manual activation | `{ value: string }` | yes: keeps the current tab |

Setting `value` from code fires nothing; selecting the selected tab again fires nothing. Tabs and panels fire no events.

## Slots

Tabs: default (the `ui-tab-panel` elements), `tab` (the `ui-tab` elements), `label` (a visible label). Tab: default
(label), `prefix` (icon), `suffix` (count). Panel: default (content, or a `<template>` for a lazy panel).

## CSS parts, custom states and custom properties

Tabs: parts `label`, `header` (the strip with its scroll buttons), `body`; state `:state(overflow)`;
`--ui-tabs-border-color`. Tab: part `label`; state `:state(selected)`; `--ui-tab-indicator-color`. Panel:
`--ui-tab-panel-padding`.

## Methods

Tabs `focus()`: focuses the selected tab.

## Keyboard map

`tabsKeyboard` ([APG tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)), driven by `RovingTabindexController`
(orientation from `orientation`, wrapping, disabled tabs skipped):

| Key | Action |
| --- | --- |
| Tab | To the selected tab (one tab stop), then to its panel |
| ArrowRight / ArrowLeft | Next / previous tab (swapped in RTL), wrapping; horizontal. Selects with automatic activation |
| ArrowDown / ArrowUp | Next / previous tab, wrapping; vertical. Selects with automatic activation |
| Home / End | First / last tab. Selects with automatic activation |
| Enter, Space | Select the focused tab (manual activation) |

## Accessibility

`<div role="tablist">` in the shadow root of `ui-tabs` wraps the `tab` slot, named by `label` (`aria-label`) or by the
`label` slot (`aria-labelledby`, both in the shadow root), with `aria-orientation="vertical"` when vertical. Slotted tabs
are its children in the flat tree. `ui-tab` hosts have `role="tab"`, `aria-selected`, `aria-controls` and
`aria-disabled`; `ui-tab-panel` hosts have `role="tabpanel"`, `aria-labelledby` and `tabindex="0"`, and `hidden` while
not selected. The tab-to-panel references are among the light-DOM children of `ui-tabs`, so they resolve in one tree
(TDD §12); IDs are generated (`ui-tab-N`, `ui-tab-panel-N`) when missing. Roles are host attributes rather than
`ElementInternals`, so role queries in tests find them (as RFC-0020). The scroll buttons are `aria-hidden` and
`tabindex="-1"`: keyboard users reach every tab with the arrow keys, and focusing a tab scrolls it into view.

## Form association

Not a form control.

## Size, core modules and SSR

`@size medium` for the entry (`ui-tab` and `ui-tab-panel` alone are `simple`). Core: `HasSlotController`,
`RovingTabindexController`, `ResizeController` (created in `firstUpdated`). The scroll-button chevrons are drawn inline:
the core `chevronStart`/`chevronEnd` glyphs would add 29 B to the base runtime, which has 20 B left. SSR level: Full,
when the tabs carry `slot="tab"` in the markup (a tab adds it itself on the client). Tabs and panels that are not defined
yet are synced after `customElements.whenDefined()`.

## Built-in strings and formatting

None. Arrow keys follow the computed `direction`; the scroll buttons and their chevrons mirror in RTL.

## Alternatives considered

- **Manual slot assignment** (`slotAssignment: 'manual'`, no slot attribute at all): no server output for the strip
  before the client runs, and TDD §18 lists tabs as Full SSR.
- **`slot="nav"` required on every tab** (Shoelace): extra markup in every framework; the tab adds `slot="tab"` itself
  instead, and server-rendered pages write it.
- **Pairing by `panel`/`name` attributes only**: forces IDs or names on simple tab sets; `value` pairing with a
  position fallback covers both.
- **Panels rendered from data in the shadow root**: content must stay in the light DOM for styling, forms and
  frameworks.

## Open questions

- Decided (autonomous run): the tab strip slot is named `tab` (not in the PRD slot vocabulary, like `submenu` in
  RFC-0025); the strip is `part="header"`, the panels `part="body"`.
- Decided: `ui-change` (cancelable, `detail.value`) rather than `change`: tabs are not a form control. No `@model`, so
  no Angular value accessor or Vue `v-model` wrapper; bind `value` and `ui-change`.
- Decided: lazy panels are a `<template>` child stamped on first show; frameworks render panel content conditionally.
- Decided: scroll buttons are pointer-only and hidden from assistive technology.
- Open: close buttons on tabs (closable tabs) and tab reordering are out of scope.
