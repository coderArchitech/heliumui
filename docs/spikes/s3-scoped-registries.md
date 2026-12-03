# Spike S3: scoped custom element registries

| | |
| --- | --- |
| Task | P0-07 (TDD §13, §28) |
| Date | 2026-12-03 |
| Outcome | **ADR-004 holds.** Our components work when defined only in a scoped registry, including form association and the Popover API. One finding for consumers: a template engine that clones with `document.importNode` (Lit's default) creates elements in the **global** registry, so it must be told which registry to use. Guidance added to [packages.md](../contributing/packages.md#scoped-registries). No new ADR. |

## Question

TDD §13: do `@heliumui/ui` components work when a micro-frontend defines them only in a `CustomElementRegistry` attached to a shadow root, and does a Lit-rendered tree inside such a root upgrade from that root's registry? Target engines: Chrome 146+ and Safari 26.

## Setup

[`scripts/s3-scoped-registries.mjs`](scripts/s3-scoped-registries.mjs) loads the built packages through an import map ([`scripts/harness.mjs`](scripts/harness.mjs), no bundler), defines the class-only entries (`@heliumui/ui/button/class`, `input/class`, `checkbox/class`) as subclasses in scoped registries, and checks the results. Run in **Chromium 158.0.8127.36** (Playwright, this container):

```sh
pnpm turbo run build --filter=@heliumui/ui...
PW_CHROMIUM_PATH=/path/to/chromium node docs/spikes/scripts/s3-scoped-registries.mjs
```

## Results (Chromium 158)

| Check | Result |
| --- | --- |
| `new CustomElementRegistry()` and `attachShadow({ customElementRegistry })` | supported |
| `ui-button` is not in the global registry (defined only in scoped ones) | yes |
| `innerHTML` in a scoped root upgrades from that root's registry | yes |
| Two micro-frontends, two registries, two classes for `ui-button` on one page | yes, each upgrades with its own class |
| The component's own shadow root uses the global registry | yes, and that is fine: it holds only native elements (TDD §13 rule) |
| Form association: `FormData` from `ui-input` and `ui-checkbox` in a scoped tree | `email=a@b.c&terms=on` |
| Constraint validation and `form.reset()` | blocks submission when required and empty; reset restores the default |
| Popover API through `OverlayController` in a scoped-only element | opens in the top layer |
| `document.createElement('ui-button')` appended into the scoped root | **not upgraded** (created in the global registry) |
| `document.createElement('ui-button', { customElementRegistry })` | upgraded |
| Lit `render()` into the scoped root, default options | **not upgraded**: Lit clones its template with `document.importNode`, which uses the global registry |
| Lit `render()` with `creationScope: { importNode: (n, deep) => document.importNode(n, { selfOnly: !deep, customElementRegistry }) }` | upgraded |
| `registry.initialize()` / `upgrade()` on a subtree already created in the global registry | not upgraded (an element keeps the registry it was created with) |

## Findings

1. **Our components need nothing special.** Because our templates never render other custom elements (TDD §13, PRD delta D4), it does not matter that each component's own shadow root uses the global registry. Form association, validity, reset and the Popover API all work from a scoped-only definition.
2. **Who creates the element decides the registry.** Markup parsed into a scoped shadow root (`innerHTML`, `setHTMLUnsafe`) upgrades from that root's registry. Elements created through `document` (`createElement`, `importNode`, which is what Lit and most template engines use) belong to the global registry unless the call passes `customElementRegistry`. This is the "Lit template cloning" risk in TDD §29: it affects **consumers** who render our tags with Lit or another engine into a scoped root, not our components.
3. **Lit has a hook for it.** Lit's `RenderOptions.creationScope` takes any object with `importNode`; passing one that forwards the registry fixes rendering. `@lit-labs/scoped-registry-mixin` does this for Lit hosts. React, Vue and Angular create elements through `document.createElement` and need their own support or a wrapper root that uses `innerHTML`/`setHTMLUnsafe`.
4. **`define()` and `defineWithPrefix()` only use the global registry.** That is intended: scoped registries are defined with `registry.define(tag, class extends UiButton {})` (TDD §13 example). A `registry` parameter could be added later if teams ask; it is not needed for correctness.

## Other engines (not run here)

Only Chromium is installed in this container. From documented support data at the time of writing: Safari 26 ships scoped custom element registries (the TDD §13 target); Firefox does not ship them yet. The custom-prefix fallback (`defineWithPrefix`, ADR-004) remains the cross-browser recommendation for micro-frontends until Firefox ships. **Left for people:** run the script in Safari 26 (Playwright WebKit is close but not identical to Safari) and re-check finding 2 there.

## Recommendation

Keep ADR-004 and the TDD §13 guidance unchanged. Add to the consumer docs: when rendering `ui-*` tags into a scoped root, create them through that root (`innerHTML`, `setHTMLUnsafe`), through `document.createElement(tag, { customElementRegistry })`, or with Lit's `creationScope`; otherwise they stay undefined.
