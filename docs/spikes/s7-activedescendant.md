# Spike S7: `aria-activedescendant` and ARIA element reflection

| | |
| --- | --- |
| Task | P0-11 (TDD §12, §20, §28) |
| Date | 2026-12-03 |
| Outcome | **Keep the TDD §20 focus models.** Combobox: data-driven options in the component's own shadow root, `aria-activedescendant` by ID inside that root. Select: light-DOM `ui-option` children with roving focus, no active descendant. Element reflection is used only inner-to-outer, as TDD §12 says. No new ADR. Screen-reader passes are left for people. |

## Question

TDD §12 and §20 avoid ARIA ID references across shadow boundaries: the combobox renders its options in its own shadow root so `aria-activedescendant` stays in one tree, and the select moves real focus. Is that still needed, now that ARIA element reflection (`ariaActiveDescendantElement`, `ariaLabelledByElements`, …) has shipped? Which directions of reference does the platform accept?

## Setup

[`scripts/s7-activedescendant.mjs`](scripts/s7-activedescendant.mjs) builds seven small cases and reads Chromium's accessibility tree (CDP `Accessibility.getFullAXTree`), which is what screen readers receive through the platform accessibility API. Run in **Chromium 158.0.8127.36** in this container:

```sh
PW_CHROMIUM_PATH=/path/to/chromium node docs/spikes/scripts/s7-activedescendant.mjs
```

## Results (Chromium 158, accessibility tree)

| Case | Reference | Result |
| --- | --- | --- |
| A | Input and options in one shadow root, `aria-activedescendant="o2"` (combobox plan) | Active descendant exposed: "Same two" |
| B | Input in a shadow root, options in the host's light DOM, `input.ariaActiveDescendantElement = option` (inner to outer) | Getter returns the option; exposed: "Light two" |
| B | Same input, `ariaLabelledByElements = [label in the document]` | Accessible name "Outer label" |
| C | Element in the document pointing **into** a shadow root (outer to inner) | Getter returns `null`; no relation exposed |
| G | Input in one shadow root pointing into a **sibling** component's shadow root | Getter returns `null`; no relation exposed |
| D | `ElementInternals.ariaActiveDescendantElement` on a combobox host pointing at its light-DOM child | Supported; relation exposed |
| F | Shadow DOM Reference Target (`attachShadow({ referenceTarget })`), outer `aria-activedescendant` naming the host | Supported in this Chromium; relation forwarded to the inner option "Target two" |

## Findings

1. **One shadow root with IDs (case A) works everywhere ARIA works.** It is the combobox plan and needs no new platform features.
2. **Element reflection only works inward-to-outward (B, D).** A reference may point to an element in the same tree or in a shadow-including ancestor tree. Outer-to-inner (C) and sibling-to-sibling (G) references are silently dropped, the getter returns `null`, and nothing reaches assistive technology. This matches TDD §12: use reflection only from an inner element to a light-DOM element.
3. **That direction is enough for a light-DOM listbox.** A select or combobox whose focusable input is in its shadow root could point `ariaActiveDescendantElement` at a slotted `ui-option` (B), or the host could do it through `ElementInternals` (D). It is a valid alternative to roving focus for `ui-select`, but it depends on support in every engine and screen reader (below), while roving focus does not. Keep roving focus for the select (TDD §20).
4. **Reference Target (F) solves outer-to-inner**, for example an app's own `<label for>` or `aria-describedby` pointing at our host. It is not in every engine yet, so it stays progressive enhancement (TDD §12 tooltip rule: use it where supported, otherwise mirror text into `aria-description`).

## Other engines and screen readers (not run here)

Only Chromium is installed, and no screen reader runs in a container. From documented support data at the time of writing, to be confirmed:

| Feature | Chromium | WebKit / Safari | Gecko / Firefox |
| --- | --- | --- | --- |
| `aria-activedescendant` by ID in one tree (case A) | yes | yes | yes |
| ARIA element reflection on elements (B) | yes (verified here) | shipped (Safari 16.4+) | shipped (Firefox 136+) |
| Element reflection on `ElementInternals` (D) | yes (verified here) | check | check |
| Reference Target (F) | yes in this build (verified here) | not in release | not in release |

Screen readers read the relation from the platform accessibility API, so a relation that is exposed (rows marked "exposed" above) should be announced the same whether it came from an ID or from reflection. That still needs a manual check: **left for people:** NVDA + Firefox and Chrome, JAWS + Chrome, VoiceOver + Safari (macOS and iOS), TalkBack + Chrome, on the combobox prototype once P2-15 exists, plus the same script in Playwright Firefox and WebKit.

## Recommendation

No change to TDD §12 or §20: combobox options stay data-driven in one shadow root (PRD delta D3), the select keeps roving focus, and element reflection is used only from inner elements to light-DOM elements. Revisit the select's focus model only if roving focus causes screen-reader problems in the P1-20 audit; case B/D is the tested alternative.
