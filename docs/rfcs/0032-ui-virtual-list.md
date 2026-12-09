---
status: accepted
date: 2026-12-09
tag: ui-virtual-list
class: UiVirtualList
priority: P0
task: P1-31
size-tier: medium
---

# RFC-0032: `VirtualizerController` and `ui-virtual-list`

## Problem and use cases

Select, combobox, list and the data grid window long lists (TDD §19, §20). The windowing math is built once, in core,
ahead of the grid stream (critical path, ADR-011). `ui-virtual-list` is its first consumer and a component in its own
right: long read-only lists (logs, feeds, results).

## Core: `VirtualizerController` (`@heliumui/core/virtualizer`)

Its own subpath and shared-controller size entry (1.5 kB, ADR-013); never in the base runtime.

| Member | Description |
| --- | --- |
| `new VirtualizerController(host, { scroller, count, itemSize, overscan = 5 })` | Getters read on every update, so the host's own properties drive it. |
| `range: { start, end, offset, size }` | The window to render (`[start, end)`), its offset and the spacer size, computed in `hostUpdate` from cached values (no layout reads in render). |
| `scrollToIndex(index, 'start' \| 'nearest')` | Scrolls the scroller so the item is in view. |
| `computeRange(input)` | Pure function for Node tests and the grid model. |
| `MAX_SIZE` | 8,000,000 px: above it the spacer is capped and scrolling is scaled (TDD §19). |

Scroll listener: passive, batched with `requestAnimationFrame`, added after the first update, removed (with the pending
frame) on disconnect. The viewport size comes from `ResizeController`. A scroll inside the same window renders nothing.

## Properties and attributes (`ui-virtual-list`)

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | – | `T[]` | `[]` | no | The data. |
| `renderItem` | – | `(item, index) => unknown` | `String(item)` | no | Draws one item. |
| `itemSize` | `item-size` | `number` | `0` | yes | Item block size in px; `0` uses `--ui-row-height` (measured). |
| `label` | `label` | `string` | `''` | yes | Accessible name (or the `label` slot). |

## Events

None: scrolling is not a value change. A `ui-viewport-change` belongs to the grid (TDD §19).

## Slots

`label`: a visible label.

## CSS parts, custom states and custom properties

Parts `label`, `body` (the scroll container, `role="list"`). `--ui-virtual-list-height` (default `20rem`),
`--ui-virtual-list-item-padding`.

## Methods

`scrollToIndex(index, align = 'nearest')`.

## Keyboard map

None: the list is one tab stop and scrolls natively. No keyboard map is exported.

## Accessibility

Data-driven composite (TDD §12): `list` and `listitem`s in the shadow root. Items carry `aria-posinset`/`aria-setsize`
for the full list. Items outside the window are not in the accessibility tree (documented limit).

## Form association

Not a form control.

## Size, core modules and SSR

`medium`. Core: `VirtualizerController`, `ResizeController`, `HasSlotController`. Offsets go through the CSSOM
(`style.setProperty`), not style attributes, for a strict CSP. SSR level: Full shell (items are a property).

## Built-in strings and formatting

None.

## Alternatives considered

- **`@lit-labs/virtualizer`**: rejected in ADR-011 (second dependency, about 7.5 kB).
- **Keyed items** (`repeat`): would create and destroy nodes while scrolling; TDD §19 asks for recycling by slot.
- **Variable item heights**: P2 (TDD §19), with a measured cache.
- **Benchmark**: TDD §25 names none for the list; `select-open-10k` and `grid-100k-scroll` cover the controller once
  the combobox and grid use it.
