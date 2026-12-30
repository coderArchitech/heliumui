# Internal accessibility pre-audit (December 2026)

**Internal engineering review, not a conformance claim.** It prepares the external audit (task R-09, TDD §28 Gate C): it runs every automated check the repository has, adds a scripted sweep for the criteria those checks do not cover, fixes the small defects it found, and lists what the auditor should look at. Conformance levels stay in [acr-draft.md](./acr-draft.md) ("Not yet verified" until the manual passes and the audit).

## Scope

- The 75 custom elements of `@heliumui/ui` (every element in `packages/components/custom-elements.json`), through their 494 Storybook stories, including the `Patterns/*` pages (sign-in, settings, CRUD list, filter bar, wizard, dashboard, empty and error pages).
- WCAG 2.2 levels A and AA, read against TDD §12 (where semantics live, labelling rules, keyboard maps as data, live announcements).
- Not in scope: apps built with the library, the adapters' own markup (they render the same elements), screen readers (none is available here), Firefox and WebKit (not installed here; CI runs them).

## Method and tools

| Check | How | Result |
| --- | --- | --- |
| axe-core on every story, light / dark / high-contrast | `PW_CHROMIUM_PATH=… pnpm exec vitest run --project=storybook`, once per `STORYBOOK_THEME` (TDD §21) | 494 of 494 passed in each theme, before and after the fixes. The only rule exception is the existing `scrollable-region-focusable` on the open combobox and multi-select lists (TDD §20). |
| Keyboard maps, focus management, events, forms | All Vitest browser tests in Chromium (`--project=browser --browser=chromium`); every one of the 37 exported keyboard maps is imported by a test (`testKeyboardMap`) | 84 files: 1,816 tests passed after the PA-01 fix, 1,821 after all three fixes (one new test per fixed component) |
| Name, role, value | axe (above); tests query by role and accessible name through shadow DOM; code review of each element's template against the TDD §12 placement rule | No defect found; open questions below |
| Target size (2.5.8) | Scripted sweep: every story in **compact** density, every visible enabled target (native controls, links, ARIA widget roles, `tabindex="0"`) measured; targets under 24 × 24 px checked against the spacing exception (a 24 px circle on the target must not touch another target or its circle). Since wave 13 the same method is an automated check after every story (PA-15) | No failure (PA-14) |
| Reflow (1.4.10) | Sweep at a 320 × 640 viewport in LTR and RTL: the document must not scroll horizontally; the overflowing element is then traced to a component or the story's own layout. The wave 13 re-run also reports open popovers and dialogs that the viewport cuts | 3 component defects (fixed: PA-02, PA-03); story layouts (PA-11, fixed); overlays cut at the edge (PA-16, fixed in wave 14) |
| Text spacing (1.4.12) | Sweep: line height 1.5, letter spacing 0.12 em, word spacing 0.16 em, paragraph spacing 2 em, applied to the document **and every shadow root**; elements that newly clip text are reported | Truncation in two components (PA-04 accepted, PA-05 fixed in wave 14) |
| Focus visible (2.4.7) | Sweep: Tab through up to 12 stops per story and check the focused element (or the part that draws its ring) has an outline; repeated under Chromium's forced-colours emulation. Since wave 13 a browser test does this for every element under forced colours (PA-15) | No failure; flagged items were rings drawn on a child part or a pseudo-element, checked by hand |
| Focus not obscured (2.4.11) | Code review of sticky and fixed elements; a browser test per finding | 1 defect (fixed: PA-01), 1 open (PA-08) |
| Reduced motion | Sweep with `prefers-reduced-motion: reduce`: running CSS animations and transitions in the document and every shadow root | Only loading indicators move (PA-06) |
| Dragging (2.5.7) | Code review of every `pointerdown` handler | Alternatives exist (PA-09) |
| RTL | Code review of directional glyphs (`data-flip`, `:dir(rtl)` rules) and the RTL reflow sweep; stylelint enforces logical properties | No defect |
| Announcements (4.1.3) | Code review of `announce()` calls and `aria-live` regions | PA-07 (fixed in wave 14), open question PA-12 |

Tool versions: Chromium 158.0.8127.36 (Chrome for Testing), Playwright 1.65.1, Vitest 4.1.12, Storybook 10.6.9 with `@storybook/addon-a11y` 10.6.9, axe-core 4.14.1, Node 22.23.5. The sweep was a one-off Playwright script run against a static Storybook build; it is not part of the repository. TDD §12 lists an automated target-size test and a forced-colours visual run; neither existed at the time of the sweep. Wave 13 turned the sweep's target-size and forced-colours focus methods into tests and added forced-colours panels to the visual suite (PA-15).

## Findings

Severity: **High** fails an AA criterion in common use; **Medium** fails one in a specific configuration; **Low** a risk or a design question; **Info** evidence for the auditor.

| ID | Component | WCAG SC | Severity | Finding | Status |
| --- | --- | --- | --- | --- | --- |
| PA-01 | `ui-table` | 2.4.11 Focus not obscured (minimum) | Medium | With `--ui-table-max-height`, a row checkbox or radio scrolled to the top of the table sat entirely under the sticky header when it received focus (Shift+Tab). | Fixed in `56f87f2` (`fix(table)`): one row height of `scroll-padding-block-start`; browser test |
| PA-02 | `ui-input`, `ui-number-input`, `ui-date-picker`, `ui-date-range-picker` | 1.4.10 Reflow | High | The native input's intrinsic width (about 20 characters) set the field's min-content width: 274 px for a text field with prefix and suffix, 302 px for the date pickers, 322 px for the number input. In any grid or flex column at 320 CSS px (288 px after gutters) the field overflowed and the page scrolled sideways. | Fixed in `e6df47a` (`fix(input)`): the input gets a percentage inline size, so it is compressible; min-content widths drop to 36–97 px. A test per component |
| PA-03 | `ui-pagination` | 1.4.10 Reflow | Medium | The page buttons were one non-wrapping row (325 px with previous, next and ellipses), so pagination overflowed at 320 CSS px. | Fixed in `2129642` (`fix(pagination)`): the button list wraps; browser test |
| PA-04 | `ui-data-grid` | 1.4.12 Text spacing | Medium | Cells in fixed-width columns truncate with an ellipsis once letter and word spacing increase (for example every date in the Default story). The text stays available to assistive technology and the user can widen the column (Alt+Arrow, the column menu), but sighted users lose content until they do. Rows do not clip vertically. | Accepted in wave 14 (product decision): wrapping conflicts with the virtualiser's fixed row heights (TDD §19), so column resizing is the remedy. A browser test checks that a truncated cell and its header keep their full text as accessible name under text spacing; the data grid docs' Accessibility section tells authors to make such grids `resizable` and users how to widen a column (Alt+ArrowRight, the column menu's Wider, dragging). Auditor to confirm (question 2) |
| PA-05 | `ui-file-upload` | 1.4.12 Text spacing (and 1.3.1) | Low | Long file names are truncated with an ellipsis, with or without extra spacing; the full name is not shown anywhere visible. | Fixed in wave 14 (`fix(file-upload)`): the name wraps (`overflow-wrap: anywhere`) instead of truncating; a browser test at 320 px, with and without the text spacing, checks the full name shows and nothing overflows |
| PA-06 | `ui-spinner`, `ui-progress` (indeterminate), `ui-button` (`loading`), `ui-tree-item` (lazy loading) | 2.2.2 Pause, stop, hide | Low | Under `prefers-reduced-motion: reduce` loading indicators slow down (one turn per 2 s, one slide per 4 s) instead of stopping, by design, so that "busy" stays visible. Every other animation stops (motion tokens are 0 ms there). | Open, needs auditor check: accepted as essential, or replace with a static busy indication |
| PA-07 | `ui-textarea` | 4.1.3 Status messages | Low | With `maxlength`, the character count is part of the textarea's description (read on focus) and is not announced while typing. The browser stops input at the limit silently. | Fixed in wave 14 (`fix(textarea)`): within 10 % of `maxlength` (at least 10 characters) the count is announced through the polite `announce()` region 500 ms after typing stops, with the existing `characterCount` string; never per keystroke or for a value set from code (browser tests). Screen-reader check still needed (question 3) |
| PA-08 | `ui-toast-region` | 2.4.11 Focus not obscured (minimum) | Low | Toasts are fixed to a corner of the viewport and can cover a focused element there while shown. They are transient, pause on hover and focus, and Alt+T moves focus to them. | Open, needs auditor check |
| PA-09 | `ui-data-grid` | 2.5.7 Dragging movements | Info | The flag in the ACR draft is resolved in code: `resizable` and `reorderable` grids give every header a menu button with Move left, Move right, Wider and Narrower (P2-07), a single-pointer alternative to dragging a column edge or header, as well as the Alt+Arrow and Alt+Shift+Arrow keys. File drop has the browse button. | Needs auditor confirmation; ACR updated |
| PA-10 | `ui-combobox`, `ui-multi-select` | 1.4.10 Reflow | Low | Same cause as PA-02 but within the limit: min-content width 266 px, which fits 288 px. A prefix or a narrower column would overflow. | Open: apply the PA-02 change if a real layout overflows |
| PA-11 | Docs stories | 1.4.10 Reflow | Low | Overflow at 320 CSS px comes from the story layout, not the component: Button "In form" (non-wrapping flex row), Theme "Densities" (three-column grid), Tooltip and Popover "Placements", Menu, Popover, Tooltip and Split button "RTL" (triggers placed outside the viewport), Data grid "CSV export" (a `white-space: pre` output), App shell "Default" (a 50rem wrapper; "Collapsed" reflows). The re-run also found App shell "RTL" and "Skip link" (the same wrapper) and Tooltip "Rich and long text" (a 14rem gap). | Fixed in wave 13 (`docs(stories)`): wrapping rows, `auto-fit`/`minmax(min(100%, …), 1fr)` grids, no inline padding to push RTL triggers aside, a scrolling CSV `<pre>` region, the app shell at the canvas width. Re-run of the sweep: no story scrolls the document horizontally at 320 × 640, LTR or RTL (988 of 988). Overlays that the viewport still cuts are PA-16 |
| PA-12 | Every form control, `ui-calendar`, `ui-combobox`, `ui-alert` | 4.1.3, 3.3.1 | Info | Error text is an `aria-live="polite"` region inside each control's shadow root; the calendar title and combobox status are live regions there too; `ui-alert` uses `role="alert"`/`status` on a shadow wrapper (TDD §12). Shadow-root live regions are the least tested area across screen readers. | Needs assistive-technology check |
| PA-13 | `ui-tooltip`, `ui-field` | 1.3.1, 4.1.2, 2.5.3 | Info | Outer-to-inner relationships are written as attributes on the inner control: the tooltip mirrors its text into `aria-description`; `ui-field` writes `aria-label` and `aria-description` on the slotted control (TDD §12, until Reference Target ships). `aria-description` support varies by screen reader. | Needs assistive-technology check |
| PA-14 | `ui-checkbox`, `ui-switch` (`sm`), `ui-table`, `ui-data-grid` (row checkboxes), `ui-tag` (selectable) | 2.5.8 Target size (minimum) | Info | Targets under 24 px in compact density: checkbox boxes 16–20 px, small switch 32 × 16 px, row checkboxes 16 px, selectable tags 22 px high. All meet the spacing exception in every story. | Needs a check in real app layouts (the exception depends on the surrounding layout) |
| PA-15 | Tooling | 2.5.8, 1.4.11 | Info | The automated target-size test and forced-colours visual baselines named in TDD §12 do not exist. | Done in wave 13 (`test(a11y)`, [testing.md](../contributing/testing.md#accessibility-checks-tdd-12)): the sweep's target-size method runs after every story in the Storybook test project (compact density, spacing exception, no allow-list; 494 of 494 pass); a browser test requires an outline at every tab stop of every element under forced-colours emulation (86 stops pass); 13 forced-colours panels in the visual suite. Their baselines were generated in CI by the `update-snapshots` label (`visual-update.yml`) after wave 13 merged, in the Playwright image like every other baseline |
| PA-17 | `ui-menu-item`, `ui-option`, `ui-combobox` and `ui-multi-select` options, `ui-data-grid` and `ui-table` selected rows, selectable `ui-tag`, `ui-pagination` current page, `ui-step` indicator; `ui-tab` | 1.4.11, 1.4.1, 1.4.3 (forced colours) | High | Found by the PA-15 forced-colours panels. In forced colours these draw `HighlightText` on `Highlight` with `forced-color-adjust: auto`, so Chromium paints its Canvas text backplate behind the text: the focused menu item, focused option, selected rows and tags, current page and current step number showed as empty white bars. The selected tab's indicator was a `box-shadow`, which forced colours remove, so the selected tab looked like the others. `ui-tree-item`, `ui-list`, `ui-segment`, `ui-side-nav-item` and the calendar already set `forced-color-adjust: none`. | Fixed in wave 13, one `fix(<component>)` commit each with a forced-colours browser test: `forced-color-adjust: none` on those rules; the tab indicator is an `::after` bar in `Highlight` in forced colours |
| PA-16 | `ui-tooltip`, `ui-menu` (submenus); same cause found in wave 14: `ui-popover`, `ui-select`, `ui-combobox`, `ui-multi-select`, `ui-date-picker`, `ui-date-range-picker` | 1.4.10 Reflow | Medium | Found by the PA-11 re-run, which also checks open overlays against the viewport. At 320 CSS px a tooltip on a trigger near the inline edge is cut by the viewport when it is wider than the room on either side of its centre (Tooltip "Open" and "Icon button": 54–101 px cut), and a submenu that fits on neither inline side is cut on its inline-end side (Menu "Submenus" and "RTL": 11 px). The panels use `position-try-fallbacks` (flip only), which has no "shift into view" step. The document does not scroll, and the tooltip text is also the trigger's description. | Fixed in wave 14 (`fix(overlay)`): `OverlayController` adds the shift step that only the JavaScript fallback had. For anchored panels it measures the panel on open, on resize and on scroll (one read per frame) and, if the viewport cuts it, moves it sideways with an inline `transform` to 8 px inside the viewport; the panel stays next to its trigger. Not CSS-only: `@position-try` options can only offer fixed alternatives (none fits a wide centred tooltip, and their fit check ignores the tooltip's centring `translate`), and tree-scoped `@position-try` in shadow roots could not be verified in Firefox and WebKit here. The same cause also cut wide popover, select, combobox and date picker panels, which are covered too; select, combobox, multi-select and menu panels are capped to the viewport width. A browser test opens each overlay at 320 CSS px, LTR and RTL, trigger at the start, centre and end (36 cases, 22 failed before) |

Summary: **9 fixed or done** (PA-01 to PA-03, one High and two Medium; PA-11, docs; PA-15, tooling; PA-17, High, found by PA-15; wave 14: PA-16, Medium, PA-05 and PA-07, Low), **1 accepted** (PA-04, column resizing is the remedy; auditor to confirm), **1 open** (PA-10: apply the PA-02 change if a real layout overflows), **6 for the auditor or an assistive-technology check** (PA-06, PA-08, PA-09, PA-12, PA-13, PA-14). No change raised a size budget, added a translation key, changed a public API, or turned off an axe rule or a test.

## What the external auditor should focus on

### Screen-reader matrix

None of these has been run. Every interactive component needs a pass with at least the first three; the rest cover the high-risk components below.

| Screen reader | Browser | Platform |
| --- | --- | --- |
| NVDA (current) | Firefox | Windows 11 |
| JAWS (current) | Chrome | Windows 11 |
| VoiceOver | Safari | macOS (current) |
| VoiceOver | Safari | iOS (current) |
| TalkBack | Chrome | Android (current) |

Also: Windows High Contrast (forced colours) in Edge; zoom to 200 % and 400 %; voice control (Dragon or Voice Control) for label in name (2.5.3).

### High-risk components

| Component | Why |
| --- | --- |
| `ui-data-grid` | Largest surface: grid navigation, virtualised rows (`aria-rowindex`, `aria-rowcount`), sort, selection and resize announcements through `announce()`, cell editing (2.1.2), pinned columns, the column menu (PA-09), truncation (PA-04) |
| `ui-combobox`, `ui-multi-select` | `aria-activedescendant` inside one shadow root (spike S7), the axe `scrollable-region-focusable` exception, selected-count announcements |
| `ui-date-picker`, `ui-date-range-picker`, `ui-calendar` | Typed date plus a calendar grid in a popover; day, today, selected and range states; live title |
| `ui-dialog`, `ui-drawer` | Native modal `<dialog>`; the `live` slot that moves the toast region and live regions into the dialog while the page is inert |
| `ui-menu`, `ui-split-button`, `ui-select` | Popover-based menus and listboxes, submenus, focus return |
| `ui-tree`, `ui-tabs`, `ui-radio-group`, `ui-segmented-control` | Roles set on light-DOM hosts; roving tab index |
| `ui-toast-region`, `ui-alert` | Live regions (document-level and in shadow roots), Alt+T, timing (2.2.1), PA-08 |
| `ui-field`, `ui-tooltip` | Outer-to-inner naming through `aria-label`/`aria-description` (PA-13) |
| `ui-file-upload` | Drop zone and browse button, progress per file, error announcements, PA-05 |

### Open questions for the auditor

1. Is a loading indicator that slows down, rather than stops, under reduced motion acceptable (PA-06)?
2. Do fixed-width data grid columns that truncate under text spacing fail 1.4.12 when columns can be resized by keyboard and menu (PA-04, accepted on that basis)?
3. Is the textarea's near-limit count announcement (polite, 500 ms after typing stops, PA-07) helpful rather than noisy with each screen reader?
4. Is the default toast `duration` of 5 s acceptable for 2.2.1, given that toasts pause on hover and focus and stay while they have actions?
5. Is the column menu an acceptable single-pointer alternative for column resize and reorder (PA-09)?
6. Is the `aria-description` mirroring in `ui-tooltip` and `ui-field` announced reliably enough until Reference Target ships (PA-13)?
7. Is Alt+T (toasts) acceptable under 2.1.4, or should it be configurable?

## After the audit

Record each audit finding next to these (fixed in a commit, or accepted in writing by the product owner), update [acr-draft.md](./acr-draft.md) and the generated [acr-components.md](./acr-components.md) (`pnpm --filter docs compliance`), and re-run the checks above. R-09 is done when every finding is fixed or accepted; that is an entry criterion of the release candidate ([release-candidate.md](../contributing/release-candidate.md)).
