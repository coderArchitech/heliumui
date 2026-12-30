# Accessibility conformance report (ACR): draft

**Status: draft, not a conformance claim. Do not send to customers.** This draft follows the structure of the ITI VPAT® 2.5 (WCAG edition) for WCAG 2.2 levels A and AA. It records what the repository's automated checks cover and what a person still has to verify. Every criterion stays **Not yet verified** until the manual passes below and the external audit are done (PRD NFR-SEC-8, TDD §28 Gate C). The final report is published per major release and linked from the docs site.

## Product information

| | |
| --- | --- |
| Product | heliumui: `@heliumui/ui` web components, `@heliumui/core`, `@heliumui/tokens` and the React, Angular and Vue adapters |
| Version | Pre-release (`0.x`, before v1.0) |
| Report date | 2026-12-16 (draft; updated with the [internal pre-audit](./pre-audit-2026-12.md), last on 2026-12-30 for wave 14) |
| Standard | WCAG 2.2, levels A and AA |
| Scope | The 75 custom elements in `@heliumui/ui`, in the light, dark and high-contrast themes and the three densities. Apps built with the library are out of scope: several criteria depend on how the app uses the components, and the remarks say which. |
| Evidence per component | [acr-components.md](./acr-components.md), generated from the Custom Elements Manifest and the component sources by `pnpm --filter docs compliance` (checked by `pnpm lint`) |
| Contact | The accessibility owner named in the release checklist (to be filled in) |

## Evaluation methods

What exists in the repository, and what it does and does not show:

| Method | What it covers | Run for this draft |
| --- | --- | --- |
| axe-core on every Storybook story (`a11y.test: 'error'`, Storybook test project) | Automatically detectable failures: names, roles, ARIA use, colour contrast of the rendered story, landmarks, duplicate IDs | Wave 9: all stories in the light theme in Chromium; the stories changed in wave 9 also in dark and high-contrast. CI runs every story in all three themes; this draft does not quote CI results. One scoped exception: `scrollable-region-focusable` is off for the open combobox and multi-select lists (TDD §20). |
| Vitest browser tests per component | Keyboard maps (each map is exported as data and tested), focus management, events only on user interaction, form validation and `ElementInternals` | Wave 9: Chromium only (1,561 component tests passed). CI runs Chromium, Firefox and WebKit. |
| Token contrast check (`tools/check-contrast.ts` in `@heliumui/tokens`) | Every text pair at 4.5:1 and every UI pair at 3:1, in each theme | 216 of 216 pairs pass across the three themes (build output, wave 9) |
| Style rules (lint and review) | Logical CSS properties (RTL), a `forced-colors` block, focus ring on `:focus-visible`, durations at 0 under `prefers-reduced-motion` | Per component in [acr-components.md](./acr-components.md) |
| Server rendering and hydration tests | Content is in the server HTML, so it is readable before scripts run | Every element (P2-37) |
| Spike S7 (accessibility tree in Chromium) | `aria-activedescendant` and ID references stay inside one shadow root | Chromium accessibility tree only, no screen reader |
| Internal pre-audit sweep ([pre-audit-2026-12.md](./pre-audit-2026-12.md)) | Every story in Chromium: target size in compact density, reflow at 320 CSS px (LTR and RTL), text spacing, focus visible (also under forced-colours emulation), animations under reduced motion | 2026-12-16, all 494 stories; axe in all three themes (494 of 494 each) and 1,821 Chromium browser tests. Three defects fixed; open findings listed there |
| Automated target-size and forced-colours checks (wave 13, PA-15; [testing.md](../contributing/testing.md#accessibility-checks-tdd-12)) | 2.5.8 after every story in compact density, with the spacing exception (Storybook test project); an outline at every tab stop of every element under forced-colours emulation (browser tests); forced-colours screenshots of 13 panels (visual suite) | 2026-12-28, Chromium: 494 of 494 stories pass the target-size check; 86 tab stops pass the forced-colours focus test. Forced-colours baselines are created in CI (`update-snapshots` label). Eight components hid text on `Highlight` in forced colours and the selected tab lost its indicator: fixed (PA-17) |

**Not done yet** (needed before any criterion can be marked as supported):

- Screen-reader passes: NVDA with Firefox and Chrome, JAWS with Chrome, VoiceOver with Safari on macOS and iOS, TalkBack with Chrome on Android. None has been run.
- Manual keyboard pass of every story in Firefox and Safari (only automated keyboard tests exist).
- Zoom to 200 % and 400 %, reflow and text spacing on real pages (the pre-audit swept every story in Chromium), Windows High Contrast (forced colours) in Edge.
- Target-size measurement of the smallest controls in real app layouts (the pre-audit measured every story in compact density).
- The external audit (Gate C) and the audit fixes.

## Terms

- **Not yet verified**: automated evidence only; the expected result is given in the remarks.
- **Not applicable**: the library has no content of this kind.
- **App's responsibility**: the criterion is met or failed by the app that uses the components; the remarks say what the components provide.
- The VPAT terms (Supports, Partially Supports, Does Not Support) are used only in the final report, after the manual passes and the audit.

## Table 1: WCAG 2.2 level A

| Criterion | Draft result | Remarks and evidence | Manual verification needed |
| --- | --- | --- | --- |
| 1.1.1 Non-text content | Not yet verified | Icon-only controls require a `label` (`ui-icon-button`); decorative icons are hidden; axe on every story. | Screen-reader pass of icons, avatars, spinners and the data grid's sort icons. |
| 1.2.1 Audio-only and video-only (prerecorded) | Not applicable | No media components. | — |
| 1.2.2 Captions (prerecorded) | Not applicable | No media components. | — |
| 1.2.3 Audio description or media alternative (prerecorded) | Not applicable | No media components. | — |
| 1.3.1 Info and relationships | Not yet verified | Native elements in the shadow root (TDD §12); labels inside the same shadow root as their control; no ID references across shadow roots (spike S7); tables and the grid expose header relations; axe. | Screen-reader pass: labels, groups, table and grid headers, required and invalid state. |
| 1.3.2 Meaningful sequence | Not yet verified | DOM order matches visual order; logical CSS properties keep it in RTL. | Reading order with a screen reader in LTR and RTL. |
| 1.3.3 Sensory characteristics | App's responsibility | Component docs do not rely on shape or position alone. | Review of docs wording. |
| 1.4.1 Use of colour | Not yet verified | Invalid fields show an error text and icon, not colour alone; links in text are underlined; badges and tags carry text. | Visual review of every state in the three themes. |
| 1.4.2 Audio control | Not applicable | No audio. | — |
| 2.1.1 Keyboard | Not yet verified | Every interactive component exports its keyboard map as data, documents it with the `KeyboardTable` block and tests it (see [acr-components.md](./acr-components.md)). Drag interactions have alternatives: grid column resize and reorder with Alt+Arrow and Alt+Shift+Arrow on a header, file drop with the browse button. | Manual keyboard pass in Firefox and Safari. |
| 2.1.2 No keyboard trap | Not yet verified | Modal dialogs and drawers use the native modal dialog (Escape closes); popovers close on Escape and return focus; tests cover focus return. | Manual pass, including the grid's cell editing. |
| 2.1.4 Character key shortcuts | Not yet verified | Single-key commands (typeahead, arrow keys) are active only while the component has focus; the one page-wide shortcut, Alt+T to the notifications, uses a modifier. | Confirm with the auditor. |
| 2.2.1 Timing adjustable | Not yet verified | Toasts close after `duration` (5 s by default) but pause while hovered or focused, stay while they have actions, and `duration="0"` keeps them. | Auditor review of the default `duration`; app guidance for important messages. |
| 2.2.2 Pause, stop, hide | Not yet verified | The skeleton pulse stops under `prefers-reduced-motion`; motion tokens drop to 0 ms there. Loading indicators are the only content that moves on its own: under reduced motion the spinner (also in `ui-button` and lazy tree items) turns once per 2 s and indeterminate progress slides once per 4 s instead of stopping (pre-audit PA-06). | Auditor to accept slowed loading indicators, and how long they may run. |
| 2.3.1 Three flashes or below threshold | Not yet verified | No flashing content. | Visual check. |
| 2.4.1 Bypass blocks | App's responsibility | `ui-app-shell` renders a skip link and landmarks. | Skip link with each screen reader. |
| 2.4.2 Page titled | App's responsibility | — | — |
| 2.4.3 Focus order | Not yet verified | Focus moves into dialogs, drawers and popovers and returns on close (tests); roving tab index in groups; the tab panel is a tab stop. | Manual pass of overlays and the wizard pattern. |
| 2.4.4 Link purpose (in context) | App's responsibility | `ui-link` and `ui-breadcrumb-item` render native links with the app's text. | — |
| 2.5.1 Pointer gestures | Not yet verified | No path-based or multipoint gestures. | Touch check on iOS and Android. |
| 2.5.2 Pointer cancellation | Not yet verified | Activation on the native `click` (up event). | Check custom pointer handling: grid column resize, file drop zone. |
| 2.5.3 Label in name | Not yet verified | The visible `label` is the accessible name for form controls and icon buttons with text. | Spot check with voice control. |
| 2.5.4 Motion actuation | Not applicable | No device-motion input. | — |
| 3.1.1 Language of page | App's responsibility | — | — |
| 3.2.1 On focus | Not yet verified | No component changes context on focus; events fire only on user interaction, never when a property is set from code (tested). | Manual pass. |
| 3.2.2 On input | Not yet verified | Changing a value never submits or navigates by itself; `change` and `ui-change` leave that to the app. | Manual pass. |
| 3.2.6 Consistent help | App's responsibility | — | — |
| 3.3.1 Error identification | Not yet verified | Form controls show the browser's or the app's error text after the user leaves the field or submits (`:user-invalid` state), linked to the control inside its shadow root. | Screen-reader announcement of errors on submit. |
| 3.3.2 Labels or instructions | Not yet verified | Every form control takes a `label` attribute and slot and a `hint`; required fields are marked visibly and to assistive technology. | Screen-reader pass. |
| 3.3.7 Redundant entry | App's responsibility | — | — |
| 4.1.1 Parsing | Not applicable | Obsolete and removed in WCAG 2.2. | — |
| 4.1.2 Name, role, value | Not yet verified | Native elements or ARIA roles set inside one shadow root; states (expanded, selected, checked, current, invalid) reflected and tested; form values through `ElementInternals`; axe. | Screen-reader pass of every interactive component. |

## Table 2: WCAG 2.2 level AA

| Criterion | Draft result | Remarks and evidence | Manual verification needed |
| --- | --- | --- | --- |
| 1.2.4 Captions (live) | Not applicable | No media components. | — |
| 1.2.5 Audio description (prerecorded) | Not applicable | No media components. | — |
| 1.3.4 Orientation | Not yet verified | No component locks orientation. | Check on a phone in both orientations. |
| 1.3.5 Identify input purpose | Not yet verified | `ui-input` passes `autocomplete` to its native input. | App sets the right tokens; check with autofill. |
| 1.4.3 Contrast (minimum) | Not yet verified | Token contrast check: 216 of 216 pairs pass in the three themes; axe colour-contrast on every story. | Text over images and custom brand themes (`@heliumui/tokens` brand runtime) are the app's responsibility. |
| 1.4.4 Resize text | Not yet verified | Sizes in `rem`; controls grow with text. | 200 % zoom and 200 % text-only zoom. |
| 1.4.5 Images of text | Not applicable | No images of text. | — |
| 1.4.10 Reflow | Not yet verified | Layout components wrap; tables and the data grid scroll in two dimensions, which the exception for data tables allows. Pre-audit at 320 CSS px: text fields, the number input, the date pickers and pagination overflowed narrow columns and were fixed (PA-02, PA-03); the remaining overflows are in docs story layouts, not components (PA-11). Overlays that fit on neither side of their trigger were cut by the viewport (tooltip, submenus, wide popover, select, combobox and date picker panels); `OverlayController` now shifts anchored panels sideways to 8 px inside the viewport, and a browser test checks every overlay at 320 CSS px in LTR and RTL (PA-16, fixed in wave 14). Long file names in `ui-file-upload` wrap (PA-05). | 320 CSS px and 400 % zoom check of real pages, in LTR and RTL, including open overlays. |
| 1.4.11 Non-text contrast | Not yet verified | UI token pairs at 3:1 (borders, focus ring, control states); `forced-colors` blocks (see [acr-components.md](./acr-components.md)). | Visual review of control boundaries and states; forced colours in Edge. |
| 1.4.12 Text spacing | Not yet verified | No fixed heights on text containers apart from controls, which grow with content. Pre-audit (spacing applied inside shadow roots too): nothing clips vertically. Long file names in `ui-file-upload` now wrap instead of being truncated (PA-05, fixed in wave 14, browser test with the spacing applied). Data grid cells in fixed-width columns still end with an ellipsis: accepted (product decision, wave 14), because wrapping conflicts with the virtualiser's fixed row heights (TDD §19); the full text stays in the cell for assistive technology (browser test), and in a `resizable` grid users widen the column with Alt+ArrowRight, the column menu's Wider item or by dragging, as the data grid docs say (PA-04). | Text-spacing bookmarklet on real pages; auditor to confirm that column resizing is an acceptable way to reveal truncated grid cells. |
| 1.4.13 Content on hover or focus | Not yet verified | Tooltips stay while hovered, close on Escape without moving focus, and show on focus. | Manual check of tooltips and popovers. |
| 2.4.5 Multiple ways | App's responsibility | — | — |
| 2.4.6 Headings and labels | App's responsibility | Components take the app's label text. | — |
| 2.4.7 Focus visible | Not yet verified | Focus ring on `:focus-visible` from tokens, 3:1 against its surroundings, also in forced colours. | Manual keyboard pass in all themes. |
| 2.4.11 Focus not obscured (minimum) | Not yet verified | Overlays render in the top layer. The data grid keeps focused cells clear of its sticky header and pinned columns (scroll padding); `ui-table` now does the same for its sticky header (PA-01, fixed). Fixed-position toasts can cover content near their corner while shown (PA-08, open). | Check toasts and app-level sticky headers. |
| 2.5.7 Dragging movements | Not yet verified | Grid column resize and reorder have keyboard alternatives (Alt+Arrow, Alt+Shift+Arrow on a header) and a single-pointer alternative: the header's column menu (in `resizable` and `reorderable` grids) has Move left, Move right, Wider and Narrower (P2-07; PA-09). File upload has a browse button. | Auditor to confirm the column menu satisfies 2.5.7. |
| 2.5.8 Target size (minimum) | Not yet verified | Control heights are at least 24 px in every density (compact `sm` is 1.5rem). Pre-audit in compact density: the targets under 24 px (checkbox boxes 16–20 px, small switch 16 px high, table and grid row checkboxes 16 px, selectable tags 22 px high) all meet the spacing exception in every story (PA-14). Since wave 13 this is checked automatically after every story (PA-15). | Measure in real app layouts, where the spacing exception depends on the app. |
| 3.1.2 Language of parts | Not yet verified | Components translate their own strings from the nearest `lang` (translation packs, P2-36). | Screen-reader pronunciation with a `lang` change. |
| 3.2.3 Consistent navigation | App's responsibility | — | — |
| 3.2.4 Consistent identification | App's responsibility | The same component has the same name and role everywhere. | — |
| 3.3.3 Error suggestion | App's responsibility | Components show the app's error text; native messages come from the browser. | — |
| 3.3.4 Error prevention (legal, financial, data) | App's responsibility | `ui-dialog` supports confirmation steps. | — |
| 3.3.8 Accessible authentication (minimum) | App's responsibility | `ui-input` allows paste and password managers (`autocomplete`). | — |
| 4.1.3 Status messages | Not yet verified | `announce()` from `@heliumui/core` and the toast region use live regions; selection counts and validation errors are announced without moving focus. The textarea's character count is part of its description, read on focus; near the limit (within 10 % of `maxlength`, at least 10 characters) it is also announced politely 500 ms after typing stops, never per keystroke or for a value set from code (PA-07, fixed in wave 14). Error text is an `aria-live` region inside each control's shadow root (PA-12). | Screen-reader pass of toasts, character counts, selection counts, loading states and error text. |

## What is left for people

1. The screen-reader and manual passes listed under "Not done yet", recorded per component (the "Still to verify by a person" column).
2. The external audit (Gate C), its fixes, and a re-test.
3. Turning this draft into the VPAT 2.5 report for the v1.0 release, with Section 508 and EN 301 549 tables, and linking it from the docs site.
