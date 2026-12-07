# TDD: Lightweight Framework-Agnostic Component Library

Nov 26, 2026 · @nitesh

Technical design for implementing Doc.

## 1. Document info and scope

This TDD explains how to build v1.0 of the library described in the PRD. It covers the repository, build, runtime architecture, component patterns, code generation, testing, documentation, release automation and the order of work. Every design choice traces to a PRD requirement ID in brackets, for example \[FR-FW-2\].

| Field | Value |
| --- | --- |
| Status | Draft for engineering review |
| TDD version | 0.1 |
| Audience | Library engineers, reviewers, platform and DevOps, adopting teams' tech leads |
| Owners | Engineering lead (TBD), with Design and Accessibility reviewers |
| Placeholders | npm scope `@acme`, tag prefix `ui-` (same as the PRD). Resolved by P0-03: scope `@heliumui`, tag prefix `ui-`; see the naming table below |

**Naming (P0-03).** The body of this document keeps the `@acme` placeholder. Read each name through this table; code, `package.json` files and published packages use the right-hand column.

| Placeholder in this TDD / PRD | Real name |
| --- | --- |
| `@acme/ui-core` | `@heliumui/core` |
| `@acme/ui` (components) | `@heliumui/ui` |
| `@acme/tokens` | `@heliumui/tokens` |
| `@acme/icons` | `@heliumui/icons` |
| `@acme/ui-react` | `@heliumui/react` |
| `@acme/ui-angular` | `@heliumui/angular` |
| `@acme/ui-vue` | `@heliumui/vue` |
| `@acme/codemods` | `@heliumui/codemods` |
| `acme-tags` manifest analyzer plugin | `heliumui-tags` |
| `acme-ui-icons` Trusted Types policy | `heliumui-icons` |
| `Symbol.for('acme.ui.versions')` version registry (§13) | `Symbol.for('heliumui.ui.versions')` |
| Tag prefix `ui-` (`<ui-button>`, CSS layer `ui.*`, events `ui-*`) | unchanged: `ui-` |
| Example consumer prefix `acme` in §13 (`defineWithPrefix('acme', …)`) | unchanged: it is an example of a consumer's own prefix |

**Implementation notes.** Where the code differs from a code sample or decision in this document, the reason is recorded next to the code: `docs/contributing/` (`packages.md`, `core.md`, `codegen.md`, `testing.md`, `tooling.md`, `releasing.md`), package READMEs, `docs/adr/` and `docs/spikes/`. The Notes column of `wiki/Task.md` summarises each one.

**In scope:** all P0 and P1 requirements in the PRD, plus the infrastructure behind them: repo, build, codegen, tests, docs, CI/CD and releases.

**Out of scope:** the internals of individual P2 components (the patterns here still apply), the Figma kit, and consumer application architecture.

**Conventions used here**

- MUST, SHOULD and MAY follow RFC 2119 meaning.
- Code samples are TypeScript and show the intended shape. Final public APIs are fixed by each component's RFC.
- "Phase 0 spike" marks a design point that needs a short proof before it is final. Section 28 lists all spikes.

## 2. Summary of technical decisions

The library is Lit 3 + TypeScript, built per component with Vite, described by a Custom Elements Manifest that generates every adapter, tested in real browsers with Vitest 4, documented in Storybook 10 on Vercel, and released by Changesets through npm trusted publishing.

| Area | Decision | Why |
| --- | --- | --- |
| Authoring | Lit 3 \[ADR-009\], TypeScript strict, `useDefineForClassFields: false`; reactive properties in `static properties`, no decorators in components \[ADR-012\] | Lit's documented TS setup; compact output (decorators added a helper module and `lit/decorators.js` to every bundle); the manifest analyzer reads it fully |
| Encapsulation | Shadow DOM; `delegatesFocus` for single-control components | Style isolation; native focus behaviour \[ADR-001\] |
| Internal composition | Component templates never render other custom elements; shared behaviour lives in controllers and shared template functions | Makes custom prefixes and scoped registries safe; avoids nested upgrade timing bugs |
| Styles | `css` tagged templates in `*.styles.ts`, shared as one constructable stylesheet per class | One parse per class; CSP-friendly \[ADR-006\] |
| Tokens | DTCG JSON compiled by Style Dictionary to CSS custom properties in `@layer ui.tokens` | Standard format; themes and density by attribute \[FR-THEME-1..6\] |
| Build | Vite 8 library mode, one module per source file, `tsc` for declarations | Maximum sharing and tree-shaking \[FR-PKG-1..4\] |
| Dev warnings | A `development` export condition swaps in a dev build | Zero warning code in production |
| Forms | `FormAssociated` mixin over `ElementInternals` | Native forms, validation and reset \[ADR-002\] |
| Overlays | Popover API and `<dialog>`, CSS anchor positioning, lazy JS fallback positioner | Top layer, no portals, no z-index wars \[ADR-003\] |
| Code generation | `@custom-elements-manifest/analyzer` + wc-toolkit plugins + in-house Angular and Vue generators | One source of truth \[ADR-005\] |
| React | Generated wrappers on `@lit/react` plus JSX types for direct React 19 use | Typed props and events \[FR-FW-5\] |
| Angular | Generated standalone proxy components + `ControlValueAccessor` directives, built with ng-packagr | Typed templates without `CUSTOM_ELEMENTS_SCHEMA`; forms support |
| Vue | Generated wrappers for form controls (`v-model`) + `GlobalComponents` types | Uniform `v-model` for value and checked controls |
| Tests | Vitest 4 Browser Mode with the Playwright provider in Chromium, Firefox and WebKit; Storybook stories run as tests | Real Shadow DOM, layout and `ElementInternals` |
| Docs | Storybook 10 (`@storybook/web-components-vite`) on Vercel | Previews per PR \[FR-DOCS-1..7\] |
| Monorepo | pnpm workspaces + Turborepo with remote cache | Fast, affected-only CI |
| Release | Changesets with all packages on one version; npm trusted publishing (OIDC) with provenance | No long-lived tokens \[NFR-SEC-4\] |

## 3. System overview

Engineers write four kinds of source: components, styles, tokens and icons. Everything else is built or generated from them, and CI fails if a generated file is stale.

&#91;embedded content: Build and release pipeline · sources → build → manifest → generators → verify → publish\]

The manifest is the hinge: once components build, every adapter, type file, docs table and API check is generated from it.

**Build time, in order**

1. **Tokens:** Style Dictionary compiles DTCG JSON into theme CSS, TypeScript constants, Figma variables and a Tailwind theme.
2. **Components:** Vite compiles each component to its own ESM module; `tsc` emits declarations.
3. **Manifest:** the analyzer reads JSDoc and types and writes `custom-elements.json`.
4. **Generators:** read the manifest and write the React, Angular and Vue adapters, JSX and Svelte types, IDE data files, the `:not(:defined)` CSS, size-limit entries and Storybook API tables.
5. **Verify:** tests, accessibility, visual, size, package lint and API-diff checks.
6. **Publish:** npm with provenance, the CDN folder inside the tarball, Storybook to Vercel.

**Runtime, in a consumer app**

- The page loads one theme CSS file (`@acme/tokens/light.css`) and the global CSS (`@acme/ui/styles/global.css`).
- Each imported component module defines its element. Lit and `@acme/ui-core` load once, shared by every component.
- Adapters are thin: they set properties, map events and bind forms. They hold no component logic.

## 4. Monorepo and workspace setup

One pnpm workspace with Turborepo orchestration. Packages depend on each other with `workspace:*`, shared tool versions live in a pnpm catalog, and every task is cached by its inputs.

**Toolchain** (pin exact versions at kickoff; these are the major lines)

| Tool | Line | Notes |
| --- | --- | --- |
| Node.js | 24 LTS | `.nvmrc` + `engines`; npm trusted publishing needs Node 22.14+ |
| pnpm | 10 | Pinned via `packageManager` and Corepack; install scripts blocked by default |
| TypeScript | Latest stable 5.x | Re-evaluate the native TypeScript 7 compiler once stable |
| Lit | 3.x | Only runtime dependency |
| Vite | 8 | Library builds and Storybook builder |
| Vitest | 4 | Browser Mode, Playwright provider |
| Storybook | 10 | `@storybook/web-components-vite` |
| Turborepo | 2.x | Remote cache on Vercel |

**`pnpm-workspace.yaml`**

```yaml
packages:
  - packages/*
  - apps/*
  - tools/*
catalog:
  lit: ^3.3.0
  typescript: ~5.9.0
  vite: ^8.0.0
  vitest: ^4.0.0
onlyBuiltDependencies:
  - esbuild
  - playwright
minimumReleaseAge: 4320   # minutes; skip npm versions younger than 3 days
```

**Root `package.json` scripts**

```json
{
  "private": true,
  "packageManager": "pnpm@10.x",
  "scripts": {
    "dev": "turbo run dev --filter=docs...",
    "build": "turbo run build",
    "codegen": "turbo run codegen",
    "test": "turbo run test",
    "lint": "turbo run lint typecheck",
    "size": "size-limit",
    "new:component": "plop component",
    "changeset": "changeset"
  }
}
```

**`turbo.json`**

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": { "dependsOn": ["^build"], "outputs": ["dist/**", "cdn/**"] },
    "codegen": { "dependsOn": ["build"], "outputs": ["custom-elements.json", "generated/**"] },
    "typecheck": { "dependsOn": ["^build", "codegen"] },
    "lint": {},
    "test": { "dependsOn": ["^build", "codegen"], "outputs": ["coverage/**"] },
    "build-storybook": { "dependsOn": ["^build", "^codegen"], "outputs": ["storybook-static/**"] },
    "dev": { "cache": false, "persistent": true }
  }
}
```

**TypeScript configuration**

- `tsconfig.base.json` holds shared options; each package extends it and uses project references, so `tsc -b` builds in dependency order.
- Key options: `target: ES2022`, `module: ESNext`, `moduleResolution: bundler`, `strict: true`, `experimentalDecorators: true`, `useDefineForClassFields: false`, `verbatimModuleSyntax: true`, `isolatedModules: true`, `declaration: true`, `declarationMap: true`, `lib: ["ES2023", "DOM", "DOM.Iterable"]`.
- A separate `tsconfig.build.json` per package excludes tests and stories from declaration output.

**Package dependency rules** (checked by a lint script)

- `@acme/ui-core` depends only on `lit`.
- `@acme/ui` depends on `lit` and `@acme/ui-core`; `@acme/tokens` and `@acme/icons` are peer dependencies.
- Adapters depend on `@acme/ui` and declare their framework as a peer dependency.
- No package may import from `apps/*` or `tools/*`, and no cycles are allowed.

## 5. Build system and package outputs

`@acme/ui` is built as unbundled ESM: one output module per source module, with `lit` and `@acme/ui-core` left as external imports. The consumer's bundler then dedupes shared code and drops unused components. A second build produces the minified CDN bundle.

**Source layout per component**

```text
packages/components/src/button/
  button.ts           class UiButton (no side effects)
  button.styles.ts    css`` styles
  define.ts           registers <ui-button> (side effect)
  button.test.ts      Vitest browser tests
  button.stories.ts   Storybook stories
```

**`packages/components/vite.config.ts`**

```ts
import { defineConfig } from 'vite';
import { globSync } from 'node:fs';
import pkg from './package.json' with { type: 'json' };

const entries = Object.fromEntries(
  globSync('src/*/*.ts', { exclude: (f) => /\.(test|stories|styles)\.ts$/.test(f) })
    .map((file) => [file.replace(/^src\//, '').replace(/\.ts$/, ''), file]),
);

export default defineConfig({
  define: { __VERSION__: JSON.stringify(pkg.version) },
  build: {
    target: 'es2022',
    minify: false,              // consumers minify; readable stack traces
    sourcemap: true,
    lib: { entry: entries, formats: ['es'] },
    rollupOptions: {
      external: [/^lit($|\/)/, /^@lit\//, /^@acme\/ui-core($|\/)/],
      output: { preserveModules: true, preserveModulesRoot: 'src', entryFileNames: '[name].js' },
    },
  },
});
```

Declarations come from `tsc -p tsconfig.build.json --emitDeclarationOnly`. The `build` script runs Vite, then `tsc`, then `publint`.

**Exports map (`@acme/ui/package.json`, excerpt)**

```json
{
  "name": "@acme/ui",
  "type": "module",
  "sideEffects": ["./dist/*/define.js", "./dist/autoloader.js", "**/*.css"],
  "exports": {
    "./button": { "types": "./dist/button/define.d.ts", "default": "./dist/button/define.js" },
    "./button/class": { "types": "./dist/button/button.d.ts", "default": "./dist/button/button.js" },
    "./styles/global.css": "./dist/styles/global.css",
    "./styles/layout.css": "./dist/styles/layout.css",
    "./custom-elements.json": "./custom-elements.json",
    "./jsx": { "types": "./generated/jsx.d.ts" },
    "./package.json": "./package.json"
  },
  "customElements": "custom-elements.json",
  "files": ["dist", "cdn", "generated", "custom-elements.json", "*.html-data.json", "web-types.json"],
  "web-types": "./web-types.json"
}
```

The exports map is generated from the component list, so a new component cannot be shipped without its entry points.

**Development-only code**

`@acme/ui-core/env` resolves to different files per export condition. Bundlers pick `development` in dev servers, and production builds fold `DEV` to `false` and drop the warnings. Lit's own dev mode uses the same condition.

```json
"./env": { "development": "./dist/env.dev.js", "default": "./dist/env.prod.js" }
```

```ts
// env.dev.ts
export const DEV = true;
// env.prod.ts
export const DEV = false;
```

**CDN build** (`vite.cdn.config.ts`)

- Bundles Lit and core into shared chunks, minified, with one entry per component plus `autoloader.js`.
- Output goes to `cdn/` inside the npm tarball, so jsDelivr and unpkg serve it with no extra hosting.
- The release workflow writes SRI hashes to `cdn/sri.json` \[FR-PKG-6\].

**Autoloader** (CDN only, about 0.6 KB)

```ts
const base = new URL('./components/', import.meta.url);
const pending = new Set<string>();

function scan(root: ParentNode) {
  for (const el of root.querySelectorAll(':not(:defined)')) {
    const tag = el.localName;
    if (!tag.startsWith('ui-') || pending.has(tag) || customElements.get(tag)) continue;
    pending.add(tag);
    import(new URL(`${tag.slice(3)}.js`, base).href).catch(() => pending.delete(tag));
  }
}

scan(document);
new MutationObserver((records) => {
  for (const r of records) r.addedNodes.forEach((n) => n instanceof Element && scan(n.parentNode ?? n));
}).observe(document.documentElement, { subtree: true, childList: true });
```

The autoloader only scans the document; it does not look inside other shadow roots. Apps that render our tags inside their own shadow roots import components explicitly.

## 6. Design tokens pipeline and theming runtime

Tokens are DTCG JSON files in `packages/tokens/src`. Style Dictionary (v4 or later, which reads the DTCG format) compiles them into CSS custom properties scoped by `data-ui-theme` and `data-ui-density` attributes. Because custom properties inherit through shadow boundaries, setting an attribute on any ancestor re-themes every component below it.

**Source structure**

```text
packages/tokens/src/
  primitive/   color.json  space.json  radius.json  font.json  motion.json  elevation.json
  semantic/    light.json  dark.json  high-contrast.json
  density/     compact.json  comfortable.json  spacious.json
  component/   button.json  input.json  ...    (optional override hooks)
  pairs.json   text/background pairs that the contrast check verifies
```

**DTCG example**

```json
{
  "color": {
    "action": {
      "primary": {
        "bg":    { "$type": "color", "$value": "{color.blue.600}" },
        "bg-hover": { "$type": "color", "$value": "{color.blue.700}" },
        "fg":    { "$type": "color", "$value": "{color.white}" }
      }
    }
  }
}
```

**Generated CSS (light theme, excerpt)**

```css
@layer ui.tokens {
  :root, [data-ui-theme='light'] {
    color-scheme: light;
    --ui-color-action-primary-bg: oklch(0.55 0.2 260);
    --ui-color-action-primary-fg: oklch(1 0 0);
    --ui-control-height-md: 2.25rem;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-ui-theme]) { /* dark values */ }
  }
  [data-ui-density='compact'] { --ui-control-height-md: 1.75rem; --ui-space-inline-md: 0.5rem; }
  @media (prefers-reduced-motion: reduce) { :root { --ui-motion-duration-base: 0ms; } }
}
```

**Style Dictionary outputs**

| Output | File | Used by |
| --- | --- | --- |
| Theme CSS | `light.css`, `dark.css`, `high-contrast.css`, `all.css` | Apps |
| Density CSS | included in `all.css`; separate files on request | Apps |
| TypeScript | `tokens.ts` (names and values) | Data grid row heights, docs |
| Figma variables | `figma-variables.json` | Design sync \[FR-THEME-9\] |
| Tailwind v4 | `tailwind.css` with an `@theme` block mapping to `--ui-*` | Tailwind users \[FR-THEME-8\] |
| Docs data | `tokens.docs.json` | Storybook foundations pages |

A custom Style Dictionary format wraps all CSS in `@layer ui.tokens` and emits the attribute selectors above. Names follow `--ui-<category>-<role>-<variant>-<state>`.

**Contrast check** \[FR-THEME-5\]

`tools/check-contrast.ts` loads every theme, resolves each pair in `pairs.json` (for example `text.default` on `surface.raised`) to sRGB, and computes the WCAG 2 contrast ratio. Text pairs need 4.5:1, UI pairs 3:1. It runs in the `test` task of `@acme/tokens`, so a failing pair fails CI.

**Theme scoping with `<ui-theme>`**

```ts
/** Applies theme, density and brand to its subtree. @tag ui-theme */
export class UiTheme extends UiElement {
  static styles = css`:host { display: contents; }`;
  @property({ reflect: true, attribute: 'data-ui-theme' }) theme?: 'light' | 'dark' | 'high-contrast';
  @property({ reflect: true, attribute: 'data-ui-density' }) density?: 'compact' | 'comfortable' | 'spacious';
  render() { return html`<slot></slot>`; }
}
```

The element reflects attributes onto itself, so the token selectors match it and its descendants inherit the values. Apps that prefer no extra element can set the same attributes on any container.

**As built (P1-13, RFC-0015).** Declared with `static properties` (no decorators), plus `brand` → `data-ui-brand`. The HTML attributes are the `data-ui-*` selectors, so markup is themed before upgrade and on the server; a `theme`, `density` or `brand` attribute is ignored and warns in development. `@reserve display: contents; visibility: visible` exempts the element from the generated `:not(:defined)` hiding. A scope paints no background; apps give the content a surface from the scope.

**Brand themes at runtime** \[FR-THEME-3, FR-THEME-4\]

`@acme/tokens/brand` (separate entry, about 1.5 KB) exports `createBrandTheme(input)` and `adoptTheme(css, target)`:

1. Convert the brand colour to OKLCH.
2. Build a 12-step tonal scale with fixed lightness steps and the brand's hue and chroma, with chroma clamped to the sRGB gamut.
3. Map semantic tokens (action, focus, selection) to scale steps. Pick the on-colour (white or near-black) with the higher contrast, and assert 4.5:1.
4. Return a CSS string for a `[data-ui-brand='<id>']` selector.
5. `adoptTheme` puts it in a constructed `CSSStyleSheet` and adds it to `document.adoptedStyleSheets`, with no `<style>` tag (CSP-friendly).

The same function runs at build time for the Storybook theme builder \[FR-THEME-10\] and in tests, so contrast is verified for generated brands too.

## 7. Core runtime: base class and controllers

`@acme/ui-core` holds everything components share: a thin base class, a form mixin, and small Lit reactive controllers. Lit plus the base modules (base class, form mixin, registration, slot controller, glyphs, style helpers) must fit the 7 KB base-runtime budget \[NFR-PERF\]; every other controller is a separate module with its own 1.5 KB budget, imported only by the components that use it, and all of core plus Lit stays under 12 KB \[ADR-013\].

**`UiElement` base class**

```ts
import { LitElement, css, type CSSResultGroup } from 'lit';
import { DEV } from './env.js';

declare const __VERSION__: string;

export abstract class UiElement extends LitElement {
  static readonly version = __VERSION__;

  /** Shared host rules every component gets first. */
  static baseStyles: CSSResultGroup = css`
    :host { box-sizing: border-box; }
    :host([hidden]) { display: none !important; }
    *, *::before, *::after { box-sizing: inherit; }
  `;

  /** Dispatches a bubbling, composed CustomEvent and returns it (check defaultPrevented). */
  protected emit<T = undefined>(type: string, detail?: T, init: Omit<CustomEventInit<T>, 'detail'> = {}) {
    const event = new CustomEvent<T>(type, { bubbles: true, composed: true, cancelable: false, ...init, detail });
    this.dispatchEvent(event);
    return event;
  }

  /** Dev-only warning; removed from production builds. */
  protected warn(message: string) {
    if (DEV) console.warn(`<${this.localName}> ${message}`);
  }
}
```

The base class deliberately has no other features. Anything only some components need is a controller or mixin, so it is not paid for by every component.

**Shared modules in `@acme/ui-core`**

| Module | Kind | Purpose | Used by |
| --- | --- | --- | --- |
| `FormAssociated` | Mixin | `ElementInternals`, form value, validity, reset, restore, disabled (section 10) | All inputs |
| `HasSlotController` | Controller | Tracks whether named slots have content (to hide empty wrappers) | Button, input, card, alert |
| `RovingTabindexController` | Controller | One tabbable item; arrow, Home and End keys; RTL aware | Tabs, menu, radio group, toolbar, tree |
| `TypeaheadController` | Controller | Jump to an item by typing its first letters (500 ms buffer) | Select, menu, listbox, tree |
| `OverlayController` | Controller | Popover show/hide, light dismiss, focus return, open state (section 11) | Popover, menu, select, tooltip, date picker |
| `position-fallback` | Lazy module | JS positioning when CSS anchor positioning is unsupported | Loaded on demand by `OverlayController` |
| `PresenceController` | Controller | Waits for exit animations (`getAnimations()`) before hiding | Dialog, drawer, toast |
| `LocalizeController` | Controller | Locale, direction, translated strings, cached `Intl` formatters (section 17) | Any component with text or formatting |
| `ResizeController` | Controller | One shared `ResizeObserver` for all instances | Tabs overflow, data grid, textarea |
| `VirtualizerController` | Controller | Windowing for long lists (section 19) | Data grid, combobox, list |
| `announce()` | Service | Polite and assertive live regions in the document | Toast, data grid, file upload |
| `define()` | Function | Safe registration with version guard (section 13) | Every `define.ts` |
| `icons/*` | Template functions | Inline SVG for internal glyphs (chevron, close, check) | Many |

**Controller example: `HasSlotController`**

```ts
import type { ReactiveController, ReactiveControllerHost } from 'lit';

export class HasSlotController implements ReactiveController {
  constructor(private host: ReactiveControllerHost & HTMLElement, private names: string[]) {
    host.addController(this);
  }
  has(name: string) {
    return name === '[default]'
      ? [...this.host.childNodes].some((n) => n.nodeType === 3 ? n.textContent!.trim() : (n as Element).slot === '')
      : this.host.querySelector(`:scope > [slot="${name}"]`) !== null;
  }
  private onSlotChange = (e: Event) => {
    const slot = e.target as HTMLSlotElement;
    if (this.names.includes(slot.name)) this.host.requestUpdate();
  };
  hostConnected() { this.host.shadowRoot?.addEventListener('slotchange', this.onSlotChange); }
  hostDisconnected() { this.host.shadowRoot?.removeEventListener('slotchange', this.onSlotChange); }
}
```

**Rules for core code**

- No module may touch `window` or `document` at import time \[FR-SSR-3\].
- Controllers add global listeners only while needed (for example, only while an overlay is open) and remove them in `hostDisconnected`.
- Every module has a size-limit entry; the runtime budget is checked as the sum of Lit plus all core modules a P0 page needs.

## 8. Component implementation pattern

Every component is one class file, one styles file and one `define.ts`, written to the PRD's API standard. `ui-button` and `ui-input` below are the reference implementations that the generator templates copy.

*Implementation note (ADR-012):* the shipped components declare reactive properties with `static properties` (`{ reflect: true, useDefault: true }` for reflected properties with defaults) and plain class fields with JSDoc, not the decorators shown below, and avoid Lit directives such as `ifDefined`; both cost bytes against the size budgets. The repository's `packages/components/src/button` and `input` are the current reference.

**Reference: `ui-button`**

```ts
import { html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { UiElement } from '@acme/ui-core';
import { HasSlotController } from '@acme/ui-core/has-slot';
import { spinner } from '@acme/ui-core/icons';
import styles from './button.styles.js';

/**
 * Triggers an action, submits a form, or navigates when `href` is set.
 *
 * @tag ui-button
 * @status stable
 * @slot - The label.
 * @slot prefix - Content before the label, usually an icon.
 * @slot suffix - Content after the label.
 * @csspart control - The native `<button>` or `<a>`.
 * @csspart label - Wrapper around the default slot.
 * @cssprop --ui-button-radius - Corner radius.
 */
export class UiButton extends UiElement {
  static formAssociated = true;
  static styles = [UiElement.baseStyles, styles];
  static shadowRootOptions = { ...UiElement.shadowRootOptions, delegatesFocus: true };

  /** Visual weight. */
  @property({ reflect: true }) variant: 'primary' | 'secondary' | 'tertiary' | 'danger' | 'ghost' = 'secondary';
  @property({ reflect: true }) size: 'sm' | 'md' | 'lg' = 'md';
  @property({ type: Boolean, reflect: true }) disabled = false;
  /** Shows a spinner and blocks activation while keeping focus. */
  @property({ type: Boolean, reflect: true }) loading = false;
  @property({ reflect: true }) type: 'button' | 'submit' | 'reset' = 'button';
  @property() name?: string;
  @property() value?: string;
  /** Renders a link instead of a button. */
  @property() href?: string;
  @property() target?: '_blank' | '_self' | '_parent' | '_top';

  readonly #internals = this.attachInternals();
  readonly #slots = new HasSlotController(this, ['prefix', 'suffix']);

  #onClick(event: MouseEvent) {
    if (this.disabled || this.loading) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const form = this.#internals.form;
    if (!form || this.href) return;
    if (this.type === 'reset') form.reset();
    if (this.type === 'submit') {
      // A custom element cannot be a form's submitter, so use a temporary native button.
      const proxy = Object.assign(document.createElement('button'), { type: 'submit', name: this.name ?? '', value: this.value ?? '', hidden: true });
      form.append(proxy);
      form.requestSubmit(proxy);
      proxy.remove();
    }
  }

  render() {
    const content = html`
      ${this.#slots.has('prefix') ? html`<span part="prefix"><slot name="prefix"></slot></span>` : html`<slot name="prefix" hidden></slot>`}
      <span part="label"><slot></slot></span>
      ${this.#slots.has('suffix') ? html`<span part="suffix"><slot name="suffix"></slot></span>` : html`<slot name="suffix" hidden></slot>`}
      ${this.loading ? html`<span part="spinner">${spinner()}</span>` : nothing}`;

    return this.href && !this.disabled
      ? html`<a part="control" href=${this.href} target=${ifDefined(this.target)}
            rel=${ifDefined(this.target === '_blank' ? 'noopener noreferrer' : undefined)}>${content}</a>`
      : html`<button part="control" type="button" ?disabled=${this.disabled}
            aria-disabled=${this.loading ? 'true' : nothing} aria-busy=${this.loading ? 'true' : nothing}
            @click=${this.#onClick}>${content}</button>`;
  }
}
```

```ts
// define.ts
import { define } from '@acme/ui-core/define';
import { UiButton } from './button.js';
export * from './button.js';
define('ui-button', UiButton);
declare global { interface HTMLElementTagNameMap { 'ui-button': UiButton } }
```

Points worth copying:

- The inner native `<button>` gives role, keyboard activation and focus for free. `delegatesFocus` forwards `focus()` to it.
- `loading` keeps the button focusable but blocks activation (`aria-disabled`), so screen-reader users do not lose their place.
- Empty prefix and suffix wrappers are not rendered, so spacing tokens never leave stray gaps.
- Internal glyphs (the spinner) are template functions from core, never `<ui-icon>` (section 13).

**Reference: `ui-input`** (form-associated; abridged)

```ts
/**
 * @tag ui-input
 * @slot label - Rich label content; use the `label` attribute for plain text.
 * @slot hint - Help text under the field.
 * @slot prefix - Content before the text.
 * @slot suffix - Content after the text.
 * @csspart control - The native `<input>`.
 * @event input - Fires on each user edit.
 * @event change - Fires when the user commits a value.
 * @model value input
 */
export class UiInput extends FormAssociated(UiElement) {
  static styles = [UiElement.baseStyles, styles];
  static shadowRootOptions = { ...UiElement.shadowRootOptions, delegatesFocus: true };

  @property() label = '';
  @property() type: 'text' | 'email' | 'password' | 'search' | 'tel' | 'url' = 'text';
  @property() placeholder?: string;
  @property({ type: Number }) minlength?: number;
  @property({ type: Number }) maxlength?: number;
  @property() pattern?: string;
  @property() autocomplete?: string;
  @property({ type: Boolean }) clearable = false;

  @query('input') protected validationTarget!: HTMLInputElement;

  #onChange() {
    this.dispatchEvent(new Event('change', { bubbles: true }));   // native change is not composed
  }

  #onInput() {
    this.setUserValue(this.validationTarget.value);   // FormAssociated syncs form value and validity
  }

  render() {
    const error = this.showError ? this.validationMessage : '';
    return html`
      <label part="label" for="control"><slot name="label">${this.label}</slot>${this.required ? html`<span aria-hidden="true"> *</span>` : nothing}</label>
      <div part="field">
        <slot name="prefix"></slot>
        <input part="control" id="control" .value=${live(this.value)} type=${this.type}
          ?required=${this.required} ?disabled=${this.disabled} ?readonly=${this.readonly}
          placeholder=${ifDefined(this.placeholder)} minlength=${ifDefined(this.minlength)}
          maxlength=${ifDefined(this.maxlength)} pattern=${ifDefined(this.pattern)}
          autocomplete=${ifDefined(this.autocomplete) as any}
          aria-invalid=${error ? 'true' : 'false'} aria-describedby="hint error"
          @input=${this.#onInput} @change=${this.#onChange} @blur=${this.markTouched} />
        <slot name="suffix"></slot>
      </div>
      <div part="hint" id="hint"><slot name="hint"></slot></div>
      <div part="error" id="error" aria-live="polite">${error}</div>`;
  }
}
```

The label, native input, hint and error all sit in one shadow root, so `for` and `aria-describedby` resolve normally. The native `input` event is composed, so it crosses the shadow boundary and reaches the host as is. The native `change` event is not composed, so the component re-dispatches it from the host.

## 9. Styling architecture

Component styles are static: written once per class, adopted into every instance's shadow root, and driven only by tokens, reflected attributes and custom states. Consumers customise through three hooks, in order of preference: tokens, component custom properties, then `::part()`.

**Example: `button.styles.ts`**

```ts
import { css } from 'lit';
import { focusRing } from '@acme/ui-core/styles';

export default css`
  :host { display: inline-block; vertical-align: middle; }

  [part='control'] {
    display: inline-flex; align-items: center; justify-content: center;
    gap: var(--ui-button-gap, var(--ui-space-2));
    min-block-size: var(--ui-button-height, var(--ui-control-height-md));
    min-inline-size: 24px;                       /* WCAG 2.5.8 target size */
    padding-inline: var(--ui-button-padding-inline, var(--ui-space-inline-md));
    border: var(--ui-border-width) solid var(--_border, transparent);
    border-radius: var(--ui-button-radius, var(--ui-radius-control));
    background: var(--_bg); color: var(--_fg);
    font: var(--ui-font-label-md);
    transition: background-color var(--ui-motion-duration-fast) var(--ui-motion-ease-standard);
    cursor: pointer;
  }
  ${focusRing('[part="control"]')}

  :host([variant='primary']) {
    --_bg: var(--ui-button-primary-bg, var(--ui-color-action-primary-bg));
    --_fg: var(--ui-button-primary-fg, var(--ui-color-action-primary-fg));
  }
  :host([variant='primary']) [part='control']:hover { --_bg: var(--ui-color-action-primary-bg-hover); }
  :host([size='sm']) { --ui-button-height: var(--ui-control-height-sm); }
  :host([disabled]) [part='control'] { cursor: not-allowed; opacity: var(--ui-opacity-disabled); }

  @media (forced-colors: active) {
    [part='control'] { border-color: ButtonText; }
    :host([disabled]) [part='control'] { color: GrayText; border-color: GrayText; }
  }
`;
```

**Conventions**

| Concern | Rule |
| --- | --- |
| Variables | Public hooks are `--ui-<component>-<property>`. Private working variables start with `--_` and are never documented |
| Fallback chain | `var(--ui-button-primary-bg, var(--ui-color-action-primary-bg))`: component hook first, then the semantic token. No literal colour fallbacks; theme CSS is required |
| Missing theme | In dev builds, the first component to connect checks `--ui-tokens-loaded` once and warns if theme CSS is missing |
| Variants and sizes | Reflected attributes: `:host([variant='danger'])` |
| Internal states | `ElementInternals.states` and `:host(:state(user-invalid))`, `:state(open)`, `:state(checked)`, also exposed to consumers |
| Parts | Stable names from a fixed list: `control`, `label`, `field`, `prefix`, `suffix`, `hint`, `error`, `panel`, `header`, `body`, `footer`, `icon`, `count` (`count`: a character counter, added for `ui-textarea`, RFC-0017) |
| Logical properties | Only logical properties (`padding-inline`, `inset-inline-start`); a Stylelint rule rejects physical ones \[FR-I18N-4\] |
| Colour | Only `var(--ui-*)` and system colours; Stylelint rejects hex, `rgb()` and named colours in component styles |
| Motion | Durations come from tokens, which drop to 0 ms under `prefers-reduced-motion` |
| Direction | Mirrored glyphs use `:host(:dir(rtl)) [data-flip] { transform: scaleX(-1); }` |
| `!important` | Only in `:host([hidden])` |

**Focus ring helper**

```ts
export const focusRing = (selector: string) => unsafeCSS(`
  ${selector}:focus-visible {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: var(--ui-focus-ring-offset);
  }`);
```

`unsafeCSS` is fine here because the selector is a compile-time constant, never user input.

**Global CSS** (`@acme/ui/styles/global.css`, generated from the manifest)

```css
@layer ui.base {
  :where(ui-button, ui-input, ui-select /* every tag */):not(:defined) { visibility: hidden; }
  ui-button:not(:defined) { display: inline-block; min-block-size: var(--ui-control-height-md); }
  ui-input:not(:defined)  { display: block; min-block-size: calc(var(--ui-control-height-md) + 1.5rem); }
}
```

It reserves each component's size before upgrade, so registration causes no layout shift \[NFR-PERF-1\].

**Linting styles:** Stylelint with `postcss-lit` lints the CSS inside `css` template literals, plus `stylelint-use-logical` and `declaration-strict-value` for colours.

## 10. Forms integration with ElementInternals

Every input extends one mixin, `FormAssociated`, which makes it a form-associated custom element. Forms see a native control: values appear in `FormData`, `form.reset()` works, browser autofill and back/forward restore work, and constraint validation blocks submission \[ADR-002\].

**The mixin**

```ts
type Ctor<T = UiElement> = abstract new (...args: any[]) => T;

export const FormAssociated = <B extends Ctor>(Base: B) => {
  abstract class FormElement extends Base {
    static formAssociated = true;
    protected readonly internals = this.attachInternals();

    @property() name = '';
    @property({ attribute: false }) value = '';
    @property({ attribute: 'value' }) defaultValue = '';   // the value attribute, as on native inputs
    #dirty = false;
    @property({ type: Boolean, reflect: true }) disabled = false;
    @property({ type: Boolean, reflect: true }) required = false;
    @property({ type: Boolean, reflect: true }) readonly = false;

    /** Inner native control whose ValidityState is mirrored. */
    protected abstract validationTarget?: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
    #touched = false;
    #customError = '';

    get form() { return this.internals.form; }
    get validity() { return this.internals.validity; }
    get validationMessage() { return this.internals.validationMessage; }
    checkValidity() { return this.internals.checkValidity(); }
    reportValidity() { return this.internals.reportValidity(); }
    setCustomValidity(message: string) { this.#customError = message; this.updateValidity(); }

    /** Show errors only after the user has interacted or tried to submit. */
    protected get showError() { return this.#touched && !this.validity.valid; }
    protected markTouched = () => { this.#touched = true; this.syncUserInvalid(); };

    /** Override for non-string values (checkbox, multi-select). */
    protected formValue(): string | File | FormData | null { return this.value; }

    protected willUpdate(changed: PropertyValues) {
      super.willUpdate(changed);
      if (changed.has('defaultValue') && !this.#dirty) this.value = this.defaultValue;
    }

    /** Call from input handlers: marks the value as edited by the user. */
    protected setUserValue(v: string) { this.#dirty = true; this.value = v; }

    protected updated(changed: PropertyValues) {
      super.updated(changed);
      if (changed.has('value') || changed.has('disabled')) this.internals.setFormValue(this.formValue(), this.value);
      this.updateValidity();
    }

    protected updateValidity() {
      const t = this.validationTarget;
      if (this.#customError) this.internals.setValidity({ customError: true }, this.#customError, t);
      else if (t && !t.validity.valid) this.internals.setValidity(t.validity, t.validationMessage, t);
      else this.internals.setValidity({});
      this.syncUserInvalid();
    }

    private syncUserInvalid() {
      const on = this.showError;
      on ? this.internals.states.add('user-invalid') : this.internals.states.delete('user-invalid');
      this.toggleAttribute('data-user-invalid', on);
    }

    // Form-associated lifecycle callbacks
    formResetCallback() { this.#dirty = false; this.value = this.defaultValue; this.#touched = false; this.syncUserInvalid(); }
    formDisabledCallback(disabled: boolean) { this.disabled = disabled; }
    formStateRestoreCallback(state: string | File | FormData | null) { if (typeof state === 'string') this.value = state; }

    connectedCallback() {
      super.connectedCallback();
      // Fired by form.requestSubmit() and checkValidity() when invalid.
      this.addEventListener('invalid', this.#onInvalid);
    }
    #onInvalid = (e: Event) => {
      e.preventDefault();          // suppress the native bubble; we render an inline error
      this.markTouched();
    };
  }
  return FormElement;
};
```

**Behaviour decisions**

- **Errors appear after interaction.** The `user-invalid` state turns on after blur or a submit attempt, never on first render.
- **Inline errors, not bubbles.** The `invalid` event is cancelled, so the native tooltip never shows. The message renders in the `error` part inside an `aria-live="polite"` region. A tiny `focusFirstInvalid(form)` helper in core is called by `ui-button` on a failed submit.
- **Messages come from the browser.** `validationMessage` is the browser's localised message unless the app calls `setCustomValidity()`.
- **Events fire on user action only.** Setting `value` from code fires no `input` or `change` events \[PRD API standard\].

**Form value by component**

| Component | `setFormValue` value | Restore state |
| --- | --- | --- |
| Input, textarea, number, select, combobox, date picker | String (ISO 8601 for dates) | Same string |
| Checkbox, switch | `value` (default `"on"`) when checked, otherwise `null` | `"checked"` or `""` |
| Radio group | The checked radio's value | Same |
| Multi-select, checkbox group | `FormData` with one entry per selected value under `name` | JSON string of values |
| Date range picker | `FormData` with `name-start` and `name-end` | JSON string |
| File upload | `FormData` with each `File` under `name` | Not restored (browser rule) |
| Slider (range) | `FormData` with two entries | JSON string |

**Framework form bindings** (detail in section 15)

- React: `value` or `checked` set as properties every render; listen to `input` for controlled inputs.
- Angular: generated `ControlValueAccessor` directives map `writeValue` to the property and the model event to `onChange`.
- Vue: generated wrappers map `modelValue` and `update:modelValue` to the property and event named by the `@model` JSDoc tag.

## 11. Overlays, positioning and layering

All floating UI lives in the browser's top layer, through the Popover API or a modal `<dialog>`. That removes portals and z-index tokens for overlays entirely. Placement uses CSS anchor positioning, with a small JavaScript fallback that loads only where the feature is missing \[ADR-003\].

**Overlay types**

| Component | Mechanism | Dismissal |
| --- | --- | --- |
| Popover, dropdown menu, select listbox, date picker panel | `popover="auto"` | Native light dismiss: Escape and outside click |
| Tooltip, hover card | `popover="manual"` | Pointer leave, blur, Escape (document listener while open) |
| Dialog, alert dialog | `<dialog>` + `showModal()` | Escape (cancelable), optional backdrop click, close button |
| Drawer (modal) | `<dialog>` + `showModal()` | Same as dialog |
| Drawer (non-modal) | `popover="manual"` | Close button, Escape |
| Toast region | `popover="manual"` | Per toast |

**Anchor and panel in one shadow root**

Anchor names are tree-scoped, so the anchor and the panel live in the same shadow root. The light-DOM trigger is slotted into an anchor wrapper:

```ts
render() {
  return html`
    <span part="anchor" class="anchor" @click=${this.toggle}><slot name="trigger"></slot></span>
    <div part="panel" popover="auto" @toggle=${this.#onToggle}><slot></slot></div>`;
}
```

```css
.anchor { anchor-name: --ui-anchor; display: inline-block; }
[popover] {
  position-anchor: --ui-anchor;
  position-area: block-end span-inline-end;
  position-try-fallbacks: flip-block, flip-inline;
  margin: var(--ui-space-1);
  inset: auto;                       /* override the UA centring */
}
```

Every instance can reuse the name `--ui-anchor`, because each shadow root is its own tree scope.

As built (P1-21, RFC-0022): `ui-popover` follows this sketch without `part="anchor"` (not in the parts vocabulary; the wrapper is a plain `.anchor`), and uses the `self-*` `position-area` keywords (`self-block-end span-self-inline-end`, and so on per `placement`). Plain logical areas resolve against the top layer's containing block, which is always left to right, so they would not mirror under `dir="rtl"`; the `self-*` forms follow the panel's own direction, inherited from the host. Escape with focus inside the popover is turned into a cancelable `ui-close` (`source: 'escape'`) by cancelling the `keydown`, which also stops the browser's light dismiss; Escape elsewhere and outside clicks stay native, non-cancelable light dismiss. No arrow yet (PRD delta, RFC-0022). The trigger's `aria-expanded` and `aria-haspopup` go on the trigger, or, for a trigger that renders its native control in its own shadow root (`part="control"`: `ui-button`, `ui-icon-button`), on that control, the element screen readers focus; `ui-tooltip` places its description the same way (section 12). Update: `position-area` is not used. Firefox resolves `self-*` areas against the containing block too, and with physical areas it still places the panel at the viewport's left edge under RTL, whatever the insets or `justify-self` (measured in CI). So `ui-popover`, `ui-select` and `ui-tooltip` pin two physical insets to the trigger's edges with `anchor()` (for example `top: anchor(bottom); left: anchor(left)` below and aligned to the start, `right: anchor(right)` instead under RTL), chosen per direction with `:host(:dir(rtl))` rules; the tooltip centres with `anchor(center)` and a -50% `translate`. The flip fallbacks mirror the `anchor()` insets. The `placement` values stay logical; this assumes a horizontal writing mode.

**`OverlayController`**

- `show()`, `hide()`, `toggle()` call `showPopover()` and `hidePopover()` and reflect `open`, plus the `:state(open)` custom state.
- On open, it records the deeply focused element (walking `shadowRoot.activeElement`). On close, it restores focus there if focus was inside the panel.
- It emits `ui-open` and `ui-close`. `ui-close` is cancelable for components that allow it.
- Positioning: if `CSS.supports('anchor-name: --a')` is false, it dynamically imports `position-fallback` on first open.

**Fallback positioner** (`@acme/ui-core/position-fallback`, budget 1.5 KB)

1. While open, it reads the anchor and panel rectangles in one `requestAnimationFrame`.
2. It tries the preferred placement, flips on the block axis, then the inline axis, and shifts to stay in the viewport with an 8 px margin.
3. It writes `translate` once per frame, with no layout reads after writes.
4. It listens to capture-phase `scroll`, `resize` and a `ResizeObserver` only while open.

**Dialog specifics**

- `show()` calls `showModal()`. Focus goes to the `autofocus` element, else the first focusable element in the body, else the dialog itself.
- The `cancel` event (Escape) becomes a cancelable `ui-close` with `detail.source = 'escape'`. If the app prevents it, the dialog stays open.
- Backdrop clicks close only when `light-dismiss` is set, detected by a click whose target is the `<dialog>` itself. Where supported, `closedby="any"` is set as progressive enhancement.
- Scroll lock uses a reference-counted `overflow: hidden` plus `scrollbar-gutter: stable` on `<html>`, so stacked dialogs unlock correctly.
- Enter and exit animations use `@starting-style` and `transition-behavior: allow-discrete`. `PresenceController` waits for `getAnimations()` to finish before emitting `ui-after-close`.

As built (P1-24, RFC-0026): `ui-dialog` has no `ui-open` (the app opens it; events fire on user actions only) and no `PresenceController`/`ui-after-close` yet (CSS transitions animate without it; keeps the shared runtime small). `closedby` is not set (its light dismiss also fires `cancel`). The modal stack, the counted scroll lock and the move of live content live in the new `@heliumui/core/modal`: the dialog registers itself after `showModal()`, and the toast region and `announce()` move into the topmost modal's reserved `live` slot (outside the PRD slot vocabulary) with `placeInModal()`. `confirm()` and `alert()` are exported by `@heliumui/ui/dialog` and build an `alertdialog` from `ui-dialog` and `ui-button` light-DOM children, focusing the least destructive action.

**Stacking edge cases**

- **Toasts above modals.** Top-layer order follows insertion order, so a toast region opened before a modal sits under it. Re-showing the region paints it above the modal, but a modal makes everything outside its flat-tree subtree inert, so the toast could not be clicked or focused (spike S4, [report](../docs/spikes/s4-overlays.md)). So while a modal is open, the toast region moves its host into the topmost open modal's light DOM (a dedicated slot in `ui-dialog`) and re-shows itself; when that modal closes, it moves back (to the next modal down, or `document.body`). The region keeps its queue and timers across the move. As built (P1-25, RFC-0027): `ui-toast-region` is one `popover="manual"` panel for the whole stack (not one popover per toast, as the table above has it), subscribes to `onModalChange()` while connected and moves with `placeInModal()`; a reconnect re-shows the panel, so it is last in the top layer, above the modal. Toasts keep their remaining time across the move (paused while disconnected). It shows at most `max` (3) toasts and queues the rest, pauses every toast while hovered or focused, and listens for Alt+T (focus the region) only while it has toasts. `toast()` from `@heliumui/ui/toast` creates the region on first use.
- **Submenus.** A submenu panel is rendered inside its parent menu's panel, so the parent stays open while the child is open. Spike S4 confirmed this in Chromium, also across shadow roots (a child element slotted into the parent's panel), because the popover ancestor check follows the flat tree. Where nesting is impossible, `showPopover({ source })` with a source inside the parent panel keeps the parent open; no `popover="manual"` fallback is needed.

As built (P1-23, RFC-0025): each `ui-menu-item` with items in its `submenu` slot renders its submenu as a `role="menu"` `popover="auto"` panel in its own shadow root, anchored to the item host (`:host { anchor-name: --ui-anchor }`, scoped to that shadow root) at its inline end; the item is slotted into the parent menu's panel, so the parent stays open. The slot name `submenu` is outside the PRD slot vocabulary (no existing name fits nested items). The menu creates a `RovingTabindexController` and `TypeaheadController` pair per level when the level is first used; a submenu's pair is hosted by its item, so it handles that level's keys before the menu does. Submenu `OverlayController` events are stopped at the item, so only the menu's own `ui-open`/`ui-close` reach the app. Menu and submenu areas are physical (`bottom span-right`, `right span-bottom`) mirrored with `:host(:dir(rtl))`, as `ui-popover`.
