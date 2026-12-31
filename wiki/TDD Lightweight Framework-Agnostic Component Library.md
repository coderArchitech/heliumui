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

`@acme/ui-core` holds everything components share: a thin base class, a form mixin, and small Lit reactive controllers. Lit plus the base modules (base class, form mixin, registration, slot controller, glyphs, style helpers) must fit the 7 KB base-runtime budget \[NFR-PERF\]; every other controller is a separate module with its own 1.5 KB budget, imported only by the components that use it, and all of core plus Lit stays under 13 KB \[ADR-013, amended in P2-13\].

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
| `!important` | Only in `:host([hidden])`. As built (P2-24, RFC-0041): `ui-avatar-group` also uses it in the per-instance constructed stylesheet that hides avatars beyond `max` (`::slotted(:nth-child(n + max+1))`), so a page rule such as `ui-avatar { display: inline-block }` cannot show them again |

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
- Shift into view (as built, wave 14, pre-audit PA-16): `position-try-fallbacks` only flips, so a panel that fits on neither side of its trigger (a centred tooltip near the inline edge, a submenu at 320 px, a wide select or combobox list) was cut by the viewport. Where anchor positioning is supported, the controller adds the fallback's shift step for panels that have an `anchor` option: while open, a `ResizeObserver` on the panel measures it once after the first layout and again when it resizes, and capture-phase `scroll` and `resize` listeners measure it again once per frame. If the viewport cuts the panel, it is moved on the inline axis only, with an inline `transform: translateX()`, to 8 px inside the viewport (its left edge stays in view if it is wider); a panel in view stays aligned with its trigger, even at the very edge. Transforms do not take part in the `position-try` fit check, so the shift never makes the panel flip. No layout reads in `render` or `willUpdate`; listeners exist only while open. It is in `@heliumui/core/overlay` (1.79 of 2 kB), not in the base runtime. Not CSS-only: `@position-try` options are fixed alternatives (none fits a wide centred tooltip, and their fit check ignores the tooltip's centring `translate`), and tree-scoped `@position-try` rules in shadow roots could not be verified in Firefox and WebKit. Select, combobox, multi-select and menu panels also cap `max-inline-size` at `100vw` less `--ui-space-2` on each side, as the tooltip and popover already did. Authors' own `transform` on `::part(panel)` is overridden while a panel is shifted.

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

As built (P2-22, RFC-0048): the menu behaviour (panel, items, submenus, roving focus, typeahead, `ui-select`/`ui-open`/`ui-close`, opening from a trigger) is an unregistered `MenuBase` class in the menu entry with a protected `trigger` getter and `renderPanel()`. `ui-menu` supplies its slotted trigger; `ui-split-button` renders its own two native buttons (main action and menu button) in its shadow root and returns the menu button as the trigger, so it nests neither `ui-menu` nor `ui-button`. The panel is anchored to a wrapper around both buttons. The same pattern (`RadioGroupBase`/`RadioBase`) shares the radio-group behaviour with `ui-segmented-control` (P2-23, RFC-0047): an unregistered base keeps the analyzer from copying the first element's slots, parts and custom properties onto the second.

As built (P2-32, RFC-0051): `ui-drawer` follows the table above: a modal drawer is a `<dialog>` opened with `showModal()` (Escape, close button, `light-dismiss` backdrop, modal stack, scroll lock and `live` slot as `ui-dialog`), a `non-modal` drawer a `role="dialog"` `popover="manual"` element (close button and Escape through `OverlayController`'s document listener; no backdrop or scroll lock; focus moves in and returns only if it is still inside). The dialog behaviour moved into an unregistered `DialogBase` in the dialog entry, which `UiDialog` and `UiDrawer` extend, each rendering its own panel. The panel is pinned to the viewport edge with physical insets mirrored by `:host(:dir(rtl))` (logical insets follow the top layer's containing block). `non-modal` is read when the drawer opens. No `ui-open`, as `ui-dialog`. Pilot finding (examples app, 2026-12-31): the toast region in a modal drawer's `live` slot stays pinned to the viewport's bottom inline-end corner and covered the drawer's footer. While a modal drawer is open it now sets `--ui-toast-region-offset` on its host (the region inherits it through the slot) to the height it covers at the bottom edge, measured with a `ResizeObserver`: the footer, or the whole panel at the `bottom`. The region adds it to its block-end inset. A non-modal drawer leaves the region in the page and sets nothing.

## 12. Accessibility implementation

The hardest accessibility problem in Web Components is that ID references cannot cross shadow boundaries. The design avoids it with one placement rule per component type, so every ARIA relationship stays inside a single tree.

**Placement rule: where semantics live**

| Component type | Where semantics live | Examples | Why it works |
| --- | --- | --- | --- |
| Single native control | A native element inside the shadow root, with its label, hint and error in the same root | Button, input, textarea, checkbox, switch, slider | `for`, `aria-describedby` and native roles all resolve inside one tree |
| Composite with light-DOM items | The host and each child item set roles through `ElementInternals` (`internals.role = 'tab'`); relationships use IDs among light-DOM siblings | Tabs, menu, tree, radio group, accordion, list | Items and panels share the document tree, so `aria-controls` and `aria-labelledby` resolve |
| Composite with data-driven items | Items rendered inside the component's own shadow root from a data property | Combobox options, data grid cells, calendar days | `aria-activedescendant` and grid relationships stay in one shadow tree |
| Overlay | Native `<dialog>` or `[popover]` in the shadow root; content slotted | Dialog, popover, drawer | Native top-layer semantics; the label is rendered inside the dialog |

**Labelling rules**

- Every labelled component accepts a `label` attribute and a `label` slot, rendered inside its own shadow root.
- Icon-only controls (`ui-icon-button`) require `label`. In dev builds a missing label logs a warning, and the a11y tests fail.
- `ui-tooltip` never acts as the only accessible name. It adds a description: where Reference Target is supported, it uses it; otherwise it mirrors its text into the trigger's `aria-description`.
- As built (P1-22, RFC-0023): no engine ships Reference Target yet, so `ui-tooltip` always mirrors its text (`content`, else the default slot's text) into `aria-description`, keeping one the author set. For a trigger that renders its native control in its own shadow root (`part="control"`: `ui-button`, `ui-icon-button`), the attribute goes on that control, the element screen readers focus; `ui-popover` places the trigger's `aria-expanded` the same way. The tooltip shows on keyboard focus only when the focused element matches `:focus-visible`, which also keeps it from showing on a tap, and its `OverlayController` has `returnFocus: false`, so closing on `focusout` never pulls focus back.
- `ariaLabelledByElements` and the other element-reflection properties are used only where an inner element must point to a light-DOM element (inner to outer), which the platform allows. Outer-to-inner references wait for Reference Target \[NFR-A11Y-5\].
- As built (P1-17, P1-18; RFC-0018, RFC-0020): `ui-checkbox-group` and `ui-radio-group` put their `group`/`radiogroup` role on a wrapper in their shadow root around the default slot (labelled by the shadow label), not on the host, because naming the host from its shadow root needs `ariaLabelledByElements` from `ElementInternals`. `ui-radio` writes `role="radio"`, `aria-checked` and `aria-disabled` as host attributes rather than through `ElementInternals`, because Playwright's and Testing Library's role queries read attributes only; it keeps `ElementInternals` for `:state(checked)`.
- As built (P1-20, RFC-0021): `ui-select` renders a native `<button role="combobox">` and the `role="listbox"` popover panel in its shadow root, with the light-DOM `ui-option` elements slotted into the panel; every ID reference (`aria-labelledby`, `aria-controls`, `aria-describedby`) stays inside that shadow root. `ui-option` writes `role="option"`, `aria-selected` and `aria-disabled`, and `ui-option-group` writes `role="group"` and `aria-label` (from its `label`), as host attributes, like `ui-radio`.
- As built (P1-15, RFC-0016): `ui-field` labels a slotted light-DOM control, an outer-to-inner case, by writing its label as `aria-label` and its hint and error as `aria-description` onto the control (only attributes the author did not set). Reference Target will replace this.

**Keyboard maps as data**

Each composite component exports its key map as metadata. The same object drives the implementation, the docs table and a shared test helper, so the three cannot drift.

```ts
export const tabsKeyboard = [
  { keys: ['ArrowRight'], action: 'Focus next tab (previous in RTL)' },
  { keys: ['ArrowLeft'], action: 'Focus previous tab (next in RTL)' },
  { keys: ['Home'], action: 'Focus first tab' },
  { keys: ['End'], action: 'Focus last tab' },
  { keys: ['Enter', ' '], action: 'Activate focused tab (manual activation)' },
] as const satisfies KeyboardMap;
```

**Live announcements**

`announce(message, { politeness })` writes to two visually hidden live regions (`polite` and `assertive`) appended once to `document.body`. They live in the document rather than in shadow roots for the most reliable screen-reader support. The text is cleared and re-set after a frame, so repeated identical messages are still read.

As built (P1-26, RFC-0024): `ui-alert` does not use `announce()`. A wrapper in its shadow root around the title and the slotted message has `role="alert"` (`warning`, `danger`) or `role="status"` (`info`, `success`), so inserting the alert or removing its `hidden` attribute announces it once, and the actions and dismiss button stay outside the region. `announce()` remains for messages with no visible region of their own (toast, data grid, file upload). Live regions in shadow roots still need the NVDA/VoiceOver pass.

As built (wave 14, pre-audit PA-07): `ui-textarea` with `maxlength` also uses `announce()` (polite) for its character count. The visible count stays a description, not a live region; once the user has typed to within 10 % of `maxlength` (at least 10 characters) the same `characterCount` text is announced 500 ms after the last `input` event, so a pause is announced once and a keystroke never is. Only user input schedules it (a `value` set from code announces nothing), and the timer is cleared on disconnect.

**Text spacing and truncation** (as built, wave 14, pre-audit PA-04 and PA-05): text that users need is wrapped rather than cut off with an ellipsis (file names in `ui-file-upload` use `overflow-wrap: anywhere`). The data grid is the accepted exception: its rows have fixed heights for the virtualiser (section 19), so cells in narrow columns truncate, also under WCAG 1.4.12 spacing. The cell keeps its full text, so its accessible name is complete, and column resizing is the remedy for sighted users (Alt+Arrow on the header, the column menu's Wider item, dragging); the data grid docs tell authors to make such grids `resizable`.

**Automated checks**

- `eslint-plugin-lit-a11y` checks templates at lint time.
- axe-core runs on every story in every theme through the Storybook a11y addon in the Vitest run \[NFR-A11Y-9\].
- Unit tests query by role and accessible name (`page.getByRole('button', { name: 'Save' })`), which proves names compute through Shadow DOM.
- `testKeyboardMap(el, map)` replays each key and asserts focus or state for every entry.
- A target-size test renders every story in compact density and asserts every interactive element is at least 24 × 24 px.
- A forced-colours run (Chromium `forcedColors: 'active'` emulation) adds visual baselines for high-contrast mode.
- As built (wave 13, pre-audit PA-15): the target-size check is an `afterEach` in Storybook's preview, so it runs after every story's `play` function in the `storybook` Vitest project (light run of the theme sweep only), with the page switched to compact density. It follows WCAG 2.5.8 rather than a flat 24 × 24 px rule: an undersized target passes when a 24 px circle centred on it crosses no other target and no other undersized target's circle (the checkbox boxes, small switch, row checkboxes and selectable tags pass this way, with no allow-list); inline targets in text are exempt, and a target partly scrolled out of a scroll container is checked once scrolled into view. Forced colours: visual baselines for 13 panels of a representative subset in the `visual` project (emulated through a Vitest browser command around Playwright's `page.emulateMedia()`), plus a non-visual `browser`-project test that tabs through every element's server-snapshot fixture with forced colours on and requires an outline at every stop (forced colours drop `box-shadow`). Details: [testing.md](../docs/contributing/testing.md#accessibility-checks-tdd-12).
- P2: nightly screen-reader smoke tests with Guidepup (VoiceOver on macOS, NVDA on Windows runners) for the most-used flows.

## 13. Registration, prefixes, scoped registries and version coexistence

One rule makes every registration option safe: **a component's template never renders another custom element.** Shared visuals (chevrons, spinners, checkmarks) are template functions from core, and shared behaviour is a controller. Our shadow roots therefore contain only native elements, so it does not matter which registry or tag name a consumer uses.

Composite components (tabs, menu, select, radio group) find their children by role or class, never by tag name:

```ts
// inside UiTabs: works whatever the tags are called
private get tabs() {
  return [...this.children].filter((el): el is UiTab => el instanceof UiTab);
}
```

**`define()` with a version guard**

```ts
export function define(tag: string, ctor: CustomElementConstructor & { version?: string }) {
  const existing = customElements.get(tag) as (CustomElementConstructor & { version?: string }) | undefined;
  if (existing) {
    if (DEV && existing !== ctor) {
      console.warn(`<${tag}> is already defined by @acme/ui ${existing.version}; ignoring ${ctor.version}. ` +
        'Two copies of the library are loaded. Use a custom prefix or a scoped registry.');
    }
    return;
  }
  customElements.define(tag, ctor);
}
```

Defining twice never throws. In dev builds, a version mismatch warns once with a fix.

**Three registration modes**

| Mode | How | When |
| --- | --- | --- |
| Default | `import '@acme/ui/button'` defines `<ui-button>` | Most apps |
| Custom prefix | `customElements.define('acme-button', class extends UiButton {})` using `@acme/ui/button/class` | Two library versions on one page in browsers without scoped registries |
| Scoped registry | Define into a `CustomElementRegistry` attached to a shadow root | Micro-frontends in browsers that support scoped registries |

Custom-prefix registration needs a subclass, because one constructor can be defined only once per registry. A helper `defineWithPrefix('acme', [UiButton, UiInput])` does this for a list of classes. *Implemented (P0-27) as a record, `defineWithPrefix('acme', { button: UiButton, input: UiInput })`, because minified class names give no reliable tag; see `docs/contributing/packages.md`.*

**Scoped registry example (micro-frontend shell)**

Scoped custom element registries ship in Chrome and Edge 146 and Safari 26 ([Chrome for Developers](https://developer.chrome.com/blog/scoped-registries)). A registry is attached through the `customElementRegistry` option of `attachShadow` ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/ShadowRoot/customElementRegistry)).

```ts
import { UiButton } from '@acme/ui/button/class';   // this micro-frontend's own bundled copy

const registry = new CustomElementRegistry();
registry.define('ui-button', class extends UiButton {});

const root = mountPoint.attachShadow({ mode: 'open', customElementRegistry: registry });
root.innerHTML = '<ui-button variant="primary">Pay</ui-button>';
```

**Phase 0 spike S3** confirms two things in Chrome 146 and Safari 26:

1. A Lit-rendered tree inside a scoped root upgrades from that root's registry. This matters for frameworks that render our tags into such roots.
2. Our components work when defined only in a scoped registry, including form association and the Popover API.

Until Firefox ships scoped registries, the docs recommend custom prefixes for cross-browser micro-frontends.

**Global version registry**

Each `define.ts` records its version in `globalThis[Symbol.for('acme.ui.versions')]`, a `Set`. Support teams can run one console command to see which versions a page loaded.

## 14. Custom Elements Manifest and code generation

`custom-elements.json` is the single source of truth for every API surface outside the component classes \[ADR-005\]. The analyzer builds it from JSDoc and TypeScript types; generators turn it into adapters, types, IDE data, docs and CI checks. Generated files are committed to `generated/` folders, and CI fails if regeneration changes them.

**JSDoc contract** (enforced by a lint rule and a manifest completeness check)

| Tag | Meaning | Required |
| --- | --- | --- |
| `@tag` | Element tag name | Yes |
| `@status` | `experimental`, `beta` or `stable`; shown as a docs badge | Yes |
| `@since` | Version that introduced it | Yes |
| `@priority` | `P0`, `P1` or `P2` from the PRD component list; missing means P0. Only P0 elements count toward "all P0 components together" (section 25; added in P2-13) | P1 and P2 elements |
| `@slot` | Each slot, including the default (`-`) | Every slot |
| `@csspart` | Each part | Every part |
| `@cssprop` | Each public custom property | Every hook |
| `@cssstate` | Each custom state, such as `user-invalid` | Every state |
| `@event` / `@fires` | Each public event with its `detail` type | Every event |
| `@model <prop> <event>` | The two-way binding pair used by Angular and Vue generators | Form controls |
| `@deprecated` | Deprecation note and replacement | When deprecated |

Every public property also needs a JSDoc description; the completeness check fails on an undocumented member.

**`custom-elements-manifest.config.mjs`**

```js
import { typeParserPlugin } from '@wc-toolkit/type-parser';
import { jsxTypesPlugin } from '@wc-toolkit/jsx-types';
import { customElementVsCodePlugin } from 'custom-element-vs-code-integration';
import { customElementJetBrainsPlugin } from 'custom-element-jet-brains-integration';
import { acmeTagsPlugin } from './tools/cem/acme-tags-plugin.mjs';   // @status, @since, @model

export default {
  globs: ['src/**/*.ts'],
  exclude: ['src/**/*.test.ts', 'src/**/*.stories.ts', 'src/**/*.styles.ts'],
  litelement: true,
  outdir: '.',
  plugins: [
    typeParserPlugin(),                                // expands type aliases into readable unions
    acmeTagsPlugin(),
    jsxTypesPlugin({ outdir: 'generated', fileName: 'jsx.d.ts' }),
    customElementVsCodePlugin({ outdir: '.' }),
    customElementJetBrainsPlugin({ outdir: '.', packageJson: true }),
  ],
};
```

These plugins exist today: the type parser and JSX types are in WC Toolkit ([jsx-types](https://www.pkgstats.com/pkg:@wc-toolkit/jsx-types)), and VS Code and JetBrains generators are listed on the analyzer's plugin page ([CEM plugins](https://custom-elements-manifest.open-wc.org/analyzer/plugins/intro)). Exact option names are confirmed in Phase 0.

**Generators run after the analyzer** (`tools/codegen`, plain Node scripts reading the manifest)

| Generator | Output | Section |
| --- | --- | --- |
| React wrappers | `packages/react/generated/*.ts` | 15 |
| Angular proxies and value accessors | `packages/angular/src/generated/*.ts` | 15 |
| Vue wrappers and `GlobalComponents` types | `packages/vue/generated/*` | 15 |
| Svelte element types | `generated/svelte.d.ts` | 15 |
| Global `:not(:defined)` CSS | `dist/styles/global.css` | 9 |
| Exports map entries | `package.json#exports` | 5 |
| size-limit entries | `.size-limit.json` | 25 |
| Storybook API data | consumed at runtime via `setCustomElementsManifest` | 22 |
| Docs completeness report | CI annotation | this section |
| API diff against the last release | CI annotation and semver check | 24 |

**Why in-house generators for Angular and Vue:** they need our `@model` mapping and our value-accessor classes, and each is about 200 lines. React uses `@lit/react` with a small generator, or WC Toolkit's `@wc-toolkit/react-wrappers` if it passes the adapter test suite in Phase 0 ([react-wrappers](https://github.com/wc-toolkit/react-wrappers)).

## 15. Framework adapters

Adapters are generated, hold no component logic, and do only three jobs: set properties instead of attributes, expose events in the framework's idiom, and bind forms. Each adapter has a playground app and an end-to-end suite running the same scenarios \[FR-FW-2, FR-FW-3\].

### React (`@acme/ui-react`)

```ts
// generated/input.ts
'use client';
import * as React from 'react';
import { createComponent, type EventName } from '@lit/react';
import { UiInput } from '@acme/ui/input';          // also defines <ui-input>

export const Input = createComponent({
  tagName: 'ui-input',
  elementClass: UiInput,
  react: React,
  displayName: 'Input',
  events: {
    onInput: 'input' as EventName<InputEvent>,
    onChange: 'change' as EventName<Event>,
    onUiClear: 'ui-clear' as EventName<CustomEvent<void>>,
  },
});
```

```tsx
// usage: a controlled input
const [email, setEmail] = useState('');
<Input label="Email" type="email" value={email} onInput={(e) => setEmail(e.currentTarget.value)} />
```

- `'use client'` makes wrappers safe in the Next.js App Router.
- `onChange` keeps the DOM meaning (fires on commit), unlike React's own inputs. Docs show `onInput` for keystroke updates. This is a deliberate choice, not an oversight (section 29).
- React 19 apps may also use `<ui-input>` directly. `@acme/ui/jsx` provides `IntrinsicElements` types generated from the manifest; the exact event prop names are verified in the Phase 0 adapter spike.
- Type tests assert prop and event types, for example that `e.currentTarget` is `UiInput`.

### Angular (`@acme/ui-angular`)

The proven pattern from Stencil's Angular output: a proxy **component whose selector is the custom element's own tag**. (Implemented as a directive with the same selector and the `UiInputComponent` name, with inputs listed in `inputs` and forwarded by a shared `proxyInputs()` helper instead of one setter each, to stay within 0.3 kB per component; see docs/contributing/adapters.md.) Angular creates `<ui-input>` (the real element), and the proxy forwards inputs to its properties. Angular then knows the tag, so `CUSTOM_ELEMENTS_SCHEMA` is not needed and templates stay type-checked.

```ts
// generated/ui-input.ts
@Component({
  selector: 'ui-input',
  standalone: true,
  template: '<ng-content></ng-content>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UiInputComponent {
  private readonly el = inject<ElementRef<UiInput>>(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);

  @Input() set label(v: string) { this.el.label = v; }
  @Input() set type(v: UiInput['type']) { this.el.type = v; }
  @Input({ transform: booleanAttribute }) set required(v: boolean) { this.el.required = v; }

  /** Typed custom event; native events such as (input) bind directly. */
  @Output() readonly uiClear = new EventEmitter<CustomEvent<void>>();

  constructor() {
    this.el.addEventListener('ui-clear', (e) => this.zone.run(() => this.uiClear.emit(e as CustomEvent<void>)));
  }
}
```

**Forms: generated value accessors**, one family per `@model` signature:

| Accessor | Selector (generated) | Writes | Listens to |
| --- | --- | --- | --- |
| `UiTextValueAccessor` | `ui-input, ui-textarea, ui-combobox` with `[formControl]`, `[formControlName]` or `[ngModel]` | `value` | `input` |
| `UiBooleanValueAccessor` | `ui-checkbox, ui-switch` | `checked` | `change` |
| `UiSelectValueAccessor` | `ui-select, ui-radio-group, ui-segmented-control, ui-date-picker` | `value` | `change` |
| `UiMultiValueAccessor` | `ui-multi-select, ui-checkbox-group` | `values` (array) | `change` |
| `UiNumberValueAccessor` | `ui-number-input, ui-slider` | `valueAsNumber` | `input` |
| `UiFileValueAccessor` (as built, P2-18) | `ui-file-upload` | `files` (array of `File`) | `change` |

```ts
@Directive({
  selector: 'ui-input[formControlName],ui-input[formControl],ui-input[ngModel]' /* + generated list */,
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UiTextValueAccessor), multi: true }],
  host: { '(input)': 'onChange($event.target.value)', '(focusout)': 'onTouched()' },
})
export class UiTextValueAccessor implements ControlValueAccessor {
  private readonly el = inject(ElementRef).nativeElement;
  onChange: (v: string) => void = () => {};
  onTouched: () => void = () => {};
  writeValue(v: string | null) { this.el.value = v ?? ''; }
  registerOnChange(fn: (v: string) => void) { this.onChange = fn; }
  registerOnTouched(fn: () => void) { this.onTouched = fn; }
  setDisabledState(disabled: boolean) { this.el.disabled = disabled; }
}
```

- Built with ng-packagr; `@angular/core` and `@angular/forms` are peer dependencies.
- Decorator `@Input` setters keep Angular 17 support. Signal inputs can replace them once the minimum version moves up.
- A `UiModule` NgModule re-exports everything for module-based apps.
- CI tests the current and previous Angular majors, with and without Zone.js.

### Vue (`@acme/ui-vue`)

Non-form components are used natively. The app sets `isCustomElement`, and Vue assigns DOM properties when the element defines them. Form controls get generated wrappers, so `v-model` works the same for value and checked controls.

```ts
// vite.config.ts in the app
vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith('ui-') } } })
```

```ts
// generated/UiInput.ts
import { defineComponent, h } from 'vue';
import '@acme/ui/input';

export const UiInput = defineComponent({
  name: 'UiInput',
  inheritAttrs: false,
  props: { modelValue: { type: String, default: undefined } },
  emits: ['update:modelValue'],
  setup(props, { attrs, slots, emit }) {
    return () => h('ui-input', {
      ...attrs,
      '.value': props.modelValue ?? '',                 // '.' prefix forces a DOM property
      onInput: (e: Event) => emit('update:modelValue', (e.target as HTMLInputElement).value),
    }, slots.default?.());
  },
});
```

The package also ships `GlobalComponents` declarations for the wrappers and template types for raw `ui-*` tags.

### Svelte and others

Svelte 5 uses the elements natively. `@acme/ui/svelte` ships a generated augmentation of `SvelteHTMLElements` for typed templates. Solid, Preact, Qwik and Astro are covered by the plain-HTML suite and the JSX types.

### Plain HTML and CDN

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@acme/tokens@1/dist/all.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@acme/ui@1/dist/styles/global.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/@acme/ui@1/cdn/autoloader.js"></script>

<ui-button variant="primary">Save</ui-button>
```

**Adapter test matrix**

| Playground | Versions in CI | Scenarios |
| --- | --- | --- |
| `playground-react` | React 18 and 19 (Vite); Next.js App Router | Render, props, events, controlled form, dialog flow, SSR smoke |
| `playground-angular` | Current and previous major; Zone.js and zoneless | Reactive Forms and `ngModel` validation, OnPush updates, events |
| `playground-vue` | Vue 3 latest; Nuxt smoke | `v-model` on all form controls, slots, events |
| `playground-html` | No build; CDN autoloader | Autoload, forms with `FormData`, strict CSP page |

**Example pages** (`apps/examples`, P1-32). The playgrounds test adapter behaviour with small scenarios; the example pages show whole screens built the way a product team would: a Vite multi-page app that imports `@heliumui/ui/<name>` entries, `@heliumui/tokens` and `@heliumui/icons` from npm (workspace links), and renders with Lit. Pages: product catalogue, operations dashboard, analytics dashboard, team management (data grid, dialogs, drawer, bulk actions) and checkout (stepper and native form validation). The library has no chart component, so the dashboards draw SVG charts in app code with tokens. The app is built and linted with the rest of the repo; it has no e2e tests of its own. Findings from building it are listed in its README.

## 16. Icons pipeline

Icons are SVG files optimised at build time and shipped as one ES module per icon. Apps register only the icons they use, so unused icons never reach a bundle. `<ui-icon>` itself is about 1 KB.

**Build** (`packages/icons`)

1. Source SVGs on a 24 px grid live in `src/svg/` (from the chosen open-source set plus custom icons; see open decisions).
2. SVGO removes metadata, fixed colours (replaced by `currentColor`), and width and height (kept as `viewBox`).
3. A generator writes `dist/<name>.js` (`export default '<svg …>…</svg>'`), an index of named exports, `dist/svg/<name>.svg` for the CDN, and `icons.json` for the docs gallery.
4. CI rejects any icon containing `<script>`, event-handler attributes or external references.

**Usage**

```ts
import { registerIcons } from '@acme/ui/icon';
import { save, mail, chevronDown } from '@acme/icons';

registerIcons({ save, mail, 'chevron-down': chevronDown });
```

```html
<ui-icon name="save"></ui-icon>                  <!-- decorative: aria-hidden -->
<ui-icon name="mail" label="Email"></ui-icon>    <!-- meaningful: role="img" + aria-label -->
```

**Resolution order inside `ui-icon`**

1. The registry from `registerIcons`.
2. The resolver set with `setIconResolver(name => Promise<string>)`. The CDN build sets it to fetch `cdn/icons/<name>.svg`.
3. If neither has it, render nothing and, in dev builds, warn with the missing name.

**Rendering**

- Each SVG string is parsed once into a `<template>`, cached by name, and cloned per instance.
- Under Trusted Types, parsing goes through a policy named `acme-ui-icons` that only accepts registry strings or sanitised fetched SVG (section 26).
- Size follows `font-size` (`--ui-icon-size`, default `1em`); colour follows `currentColor`.
- Directional icons carry `data-flip` and mirror in RTL (section 9).

**As built (P1-02, RFC-0001).** The registry, resolver and sanitiser live in `@acme/ui/icon` (`packages/components/src/icon/`), not in core. Every string, registered or fetched, is sanitised once (the TDD §26 allowlist): the string goes through the private `acme-ui-icons` policy into an inert `DOMParser` document, is filtered, and the cleaned `<svg>` is adopted with `importNode`, cached per string and cloned per instance, so no HTML sink is used. `src` loads one SVG by URL and wins over `name`. Semantics live in the shadow root: a wrapper `<span>` carries `role="img"` and `aria-label` when `label` is set, `aria-hidden="true"` otherwise. The CDN entry (`src/icon/cdn.ts`) sets the resolver, and the CDN build copies `@acme/icons`' SVG files to `cdn/icons/`. Measured 1.47 kB (`simple` tier), not "about 1 KB".

**Internal glyphs are not `<ui-icon>`.** The few glyphs components need internally (chevron, close, check, spinner, calendar) are tiny template functions in `@acme/ui-core/icons`, per the no-nested-elements rule in section 13.

## 17. Internationalisation and RTL implementation

A small translation registry plus a `LocalizeController` covers strings, formatting and direction. No locale data is bundled; formatting uses `Intl`, and translations are optional modules \[FR-I18N-1..6\].

**Translation registry**

```ts
export interface Translation {
  $code: string;                  // BCP 47, e.g. 'de' or 'pt-BR'
  $dir: 'ltr' | 'rtl';
  close: string;
  clearEntry: string;
  nextMonth: string;
  previousMonth: string;
  rowsPerPage: string;
  selectedCount: (n: number) => string;
  // ... one key per built-in string, typed
}

const translations = new Map<string, Translation>([['en', en]]);
export const registerTranslation = (...t: Translation[]) => { t.forEach((x) => translations.set(x.$code.toLowerCase(), x)); notify(); };
```

Optional packs ship as `@acme/ui/translations/<code>.js`. Apps can also register their own object, and TypeScript checks that every key is present.

**`LocalizeController`**

```ts
export class LocalizeController implements ReactiveController {
  constructor(private host: ReactiveControllerHost & HTMLElement) { host.addController(this); }

  /** Nearest lang attribute, crossing shadow boundaries, else <html lang>, else 'en'. */
  get lang(): string {
    let node: Node | null = this.host;
    while (node) {
      if (node instanceof Element && node.hasAttribute('lang')) return node.getAttribute('lang')!;
      node = node instanceof ShadowRoot ? node.host : node.parentNode;
    }
    return document.documentElement.lang || 'en';
  }
  get dir() { return this.host.matches(':dir(rtl)') ? 'rtl' : 'ltr'; }

  term<K extends keyof Translation>(key: K, ...args: unknown[]) { /* lookup: 'de-CH' → 'de' → 'en' */ }
  date(value: Date | string, opts?: Intl.DateTimeFormatOptions) { return cachedFormat('dt', this.lang, opts).format(toDate(value)); }
  number(value: number, opts?: Intl.NumberFormatOptions) { return cachedFormat('nf', this.lang, opts).format(value); }
  relativeTime(value: number, unit: Intl.RelativeTimeFormatUnit) { /* cached Intl.RelativeTimeFormat */ }

  hostConnected() { subscribers.add(this.host); }
  hostDisconnected() { subscribers.delete(this.host); }
}
```

- One shared `MutationObserver` watches `lang` and `dir` on `<html>`; changes, and `registerTranslation` calls, call `requestUpdate()` on connected subscribers.
- `Intl` formatter instances are cached in a `Map` keyed by locale and options, because creating them is costly in data-grid cells.

**RTL**

- CSS uses only logical properties (section 9); `:dir(rtl)` handles the few mirrored visuals.
- Keyboard code asks `this.localize.dir` before mapping ArrowLeft and ArrowRight, so roving focus and sliders reverse in RTL.
- Storybook has a direction toolbar, and visual tests run each story in LTR and RTL.

**Dates**

- Public values are ISO 8601 strings (`2026-11-26`); internally dates are plain `{ year, month, day }` objects, which avoids time-zone shifts from `Date`.
- Display and parsing patterns come from `Intl.DateTimeFormat#formatToParts`, so typed input follows the locale's order (for example DD.MM.YYYY in German).
- First day of the week comes from `Intl.Locale` week info where available, with a `first-day-of-week` attribute override and a fallback to Monday.
- The Temporal API is not used until it is Baseline; the internal date helpers are written so they can be swapped for it later.

As built (P2-11): the helpers are `@heliumui/core/date` (pure functions, no controller; docs/contributing/core.md). The numeric display and parsing format forces Latin digits and the Gregorian calendar, so a locale whose default is another numbering system or calendar (`ar-EG`, `fa`, `th`) still round-trips; typed non-Latin digits are not read yet. A two-digit year means 2000–2099, and ISO 8601 typed in any locale is accepted.

As built (P2-17, RFC-0038): `LocalizeController#parseNumber(text, options)` reads numbers typed in the language's format (digits of its numbering system or Latin digits, its decimal separator, group separators and the currency or unit text of `options` skipped), the inverse of `number()`. `ui-number-input` shows its value with `number()` and reads typed text with it.

As built (P2-30, RFC-0057): `ui-format-date`, `ui-format-number` and `ui-relative-time` are thin elements over `LocalizeController#date`, `#number` and `#relativeTime` (cached formatters, nearest `lang`), each its own `simple` entry, with `Intl` options as attributes and no translation keys. `ui-format-date` formats a plain ISO date as UTC midnight in UTC, so `time-zone` never shifts a calendar day. `ui-relative-time` picks the largest unit that fits (plain dates count whole days from `today()`), and sets a timer in `updated()`, only while connected, for the moment its rounded value changes (at least daily); `disconnectedCallback` clears it and reconnecting re-renders. Invalid `Intl` options render nothing with a development warning. A `lang` change on the element itself is not observed (only `<html lang>` and `dir` are), as for every localised component.

**Pseudo-localisation:** a Storybook global swaps translations for padded, accented strings (`[Ĉĺöşé ····]`), roughly 40% longer, to catch clipping \[FR-I18N-5\].

## 18. SSR and hydration

Components are written so they can render on the server through `@lit-labs/ssr` into Declarative Shadow DOM, and hydrate on the client. SSR is optional for consumers: without it, components render on the client with space reserved and no layout shift \[FR-SSR-1..4\]. Because `@lit-labs/ssr` is a Labs package, every component must also work client-only.

**Server output**

```html
<ui-button variant="primary">
  <template shadowrootmode="open">
    <style>/* adopted styles serialised */</style>
    <button part="control" type="button"><span part="label"><slot></slot></span></button>
  </template>
  Save
</ui-button>
```

**Client hydration:** apps that server-render load `@lit-labs/ssr-client/lit-element-hydrate-support.js` before any component module. Lit then hydrates the existing shadow root instead of re-rendering it.

**Authoring rules for SSR safety**

- No DOM access in constructors or at module top level. Browser-only work goes in `connectedCallback`, `firstUpdated` or controller `hostConnected`, guarded by `isServer` from `lit` where needed.
- `attachInternals()` is called in field initialisers. The SSR DOM shim tolerates it, and form behaviour starts on the client.
- `render()` must be a pure function of properties: no `Math.random()` IDs (use a counter scoped per root), no time-based output.
- Slot-dependent rendering (`HasSlotController`) renders all wrappers on the server and prunes them on the client. This avoids a hydration mismatch.

**Framework integration**

| Stack | Approach | SSR level |
| --- | --- | --- |
| Next.js (App Router) | React wrappers are client components. Deep SSR of the shadow root via `@lit-labs/nextjs` (`withLitSSR`) is optional | Full with plugin; otherwise client |
| Nuxt | Elements render as plain tags on the server and upgrade on load | Client |
| Angular SSR | Proxies render the tag; the shadow root renders on the client | Client |
| Astro, Eleventy, plain Node | `@lit-labs/ssr` `render()` directly (Eleventy has a Lit plugin) | Full |

**SSR support levels per component** (shown on each docs page)

- **Full:** static or mostly static output (button, badge, tag, card, alert, divider, stack, link, tabs, accordion, breadcrumbs).
- **Full shell, client content:** overlays render their trigger on the server; panels render on first open (popover, menu, select, date picker, dialog).
- **Client only:** components that measure the viewport (data grid, virtual list, split pane).

**Tests**

- A Node test renders each Full component with `@lit-labs/ssr` and snapshots the HTML.
- A browser test loads that HTML, hydrates it, and fails on any Lit hydration-mismatch warning, since dev mode reports mismatches.
- An import test loads every entry point in plain Node to catch top-level DOM access.

As built (P2-37): the level is a JSDoc tag, `@ssr full|shell|client`, read into the manifest (`ssr`), required by the codegen completeness check and shown by the `<SsrBadge>` doc block on every component page (the MDX check requires it); `docs/Foundations/Server rendering` explains the levels. Levels: client only for `ui-data-grid` and `ui-virtual-list`; shell for the overlays and their parts (popover, tooltip, menu, menu group and item, select, option, option group, combobox, multi-select, both date pickers, dialog, drawer, split button, toast and toast region); full for the rest. Every element, not only Full ones, is rendered and snapshotted (`packages/components/src/ssr.node.test.ts`, `__snapshots__/ssr/<tag>.html` without the serialised styles), and the browser test hydrates those snapshots in all three engines. Writing them found and fixed: `LocalizeController` used `Element`/`ShadowRoot`/`document`, which the SSR shim lacks (on the server `lang` is now the host's own attribute, else `en`); eight components read light DOM in `render`/`willUpdate` (`isServer` guards: the server sees no children, so child-dependent state applies on hydration); and `HasSlotController` returned `false` on the client's first render after rendering every wrapper on the server, a mismatch in `ui-button`, `ui-input`, `ui-number-input` and `ui-menu-item`; a server-rendered host (shadow root present at upgrade) now answers `true` for the hydrating render and prunes in the next update. `ui-tree-item` renders its chevron always, `hidden` for a leaf, instead of a conditional template.

## 19. Data grid and virtualisation design

The data grid is split into a framework-free state model, a row pipeline, a virtualiser and a thin Lit renderer. Optional features plug in as lazily loaded modules. This keeps the core under its 20 KB budget, lets the model be tested in Node, and lets the model engine be swapped (in-house or TanStack Table core) behind one interface.

&#91;embedded content: Data grid architecture · data path on the left, state model and plug-ins on the right\]

Data flows down the left side; the state model on the right tells the pipeline how to sort and filter, tells the renderer what is selected and focused, and receives user input back.

**Public API (abridged)**

```ts
export interface ColumnDef<Row> {
  id: string;
  header: string;
  field?: keyof Row;                         // or accessor
  accessor?: (row: Row) => unknown;
  width?: number; minWidth?: number; maxWidth?: number;
  pinned?: 'start' | 'end';
  sortable?: boolean;
  filter?: 'text' | 'number' | 'date' | 'set';   // loads the filtering feature on demand
  align?: 'start' | 'end' | 'center';
  format?: (value: unknown, row: Row) => string;           // fast path: plain text
  cell?: (row: Row) => TemplateResult;                     // Lit template
  renderCell?: (cell: HTMLElement, row: Row) => (() => void) | void;  // framework bridge; returns cleanup
  editable?: boolean | ((row: Row) => boolean);
}

export interface ServerDataSource<Row> {
  getRows(req: { start: number; end: number; sort: SortModel; filters: FilterModel; signal: AbortSignal }):
    Promise<{ rows: Row[]; total: number }>;
}

// <ui-data-grid> properties
// columns: ColumnDef<Row>[]   rows?: Row[]   dataSource?: ServerDataSource<Row>
// rowKey: (row) => string     selection: 'none' | 'single' | 'multiple'
// features: GridFeature[]     density follows tokens
```

**Events:** `ui-sort-change`, `ui-filter-change`, `ui-selection-change`, `ui-row-activate`, `ui-cell-edit-commit` (cancelable), `ui-viewport-change` (first and last visible row, for analytics or prefetch).

**Row pipeline (client mode):** source → filter → sort → paginate or window. Each stage is memoised on its inputs, so changing selection never re-sorts. In server mode, the pipeline is replaced by `getRows` calls for the visible range plus one page of overscan, debounced 100 ms. Superseded requests are aborted with `AbortSignal`.

**Virtualisation**

- Fixed row height from tokens per density in v1; variable heights with a measured cache are P2.
- The visible range is `floor(scrollTop / rowHeight)` with 5 rows of overscan each way. A spacer sets total height to `rowCount × rowHeight`, capped with scaled scrolling past browser height limits.
- Rows are recycled by slot index (non-keyed), so scrolling updates text in existing DOM nodes instead of creating rows.
- Column virtualisation turns on above 30 columns. Pinned columns use `position: sticky` with `inset-inline-start` and `inset-inline-end`.
- Scroll handling is passive and batched with `requestAnimationFrame`; the viewport has `contain: strict`.

As built (P2-02, RFC-0033): "recycled by slot index" is implemented as row `i` → slot `i % windowSize`, so a scroll of one row re-renders one row (not every rendered row, which cost a full text relayout per step); each row has its own `translateY`, and the focused row outside the window is just one more row. The DOM order of rows is therefore slot order, not visual order (open question in RFC-0033 for the screen-reader pass). Cells are `contain: strict`. Column tracks and pinned offsets live in a constructed style sheet adopted by the shadow root; sizes and transforms are set through the CSSOM on the elements that use them (strict-CSP safe, and no inherited custom properties that restyle every cell). Scroll positions are read in the scroll event; the column window is the pure `columnWindow()` in the model (above 30 columns, 2 columns of overscan). `renderCell` receives an empty mount element inside the cell. `grid-100k-scroll` runs (`pnpm --filter benchmarks grid-scroll`): 40.4 fps average and 33.4 ms worst frame in the authoring container, the same as `ui-virtual-list` with the same loop there (a plain scrolling `div` gets 60 fps), so it needs a CI-hardware run before the 58 fps rule can be judged.

As built (P1-31, RFC-0032): `VirtualizerController` lives in `@heliumui/core/virtualizer` (its own 1.5 KB shared-controller entry, not the base runtime). Getters for the scroller, count and item size are read on each update; the window is computed in `hostUpdate` from cached scroll position and viewport size (from `ResizeController`), so render does no layout reads, and a scroll that keeps the same window renders nothing. The spacer is capped at 8,000,000 px with scaled scrolling; the pure `computeRange()` is tested in Node. `ui-virtual-list` is its first consumer (fixed item size from `item-size` or the measured `--ui-row-height`, `list`/`listitem` with `aria-posinset`/`aria-setsize`, offsets set through the CSSOM for strict CSP). Section 25 names no list benchmark; the controller is covered by `select-open-10k`/`grid-100k-scroll` once their components use it.

As built (P2-28, RFC-0055): `ui-list` is a data-driven composite, not the light-DOM composite the section 12 table lists it as, because a virtualised list cannot leave its items to the app. `items` render as `option`s inside a shadow-root `listbox`; focus stays on the listbox and the current item is its `aria-activedescendant` (the combobox approach), so the list virtualises past 100 items with `VirtualizerController` (created lazily, row height measured from a rendered item). Selection is `none`/`single`/`multiple` with a `selected` value list and a cancelable `ui-selection-change`; Enter or a double click fires `ui-item-activate`. Typeahead reuses `TypeaheadController`, generalised to data items.

**Accessibility and keyboard (APG grid pattern)**

- `role="grid"` with `aria-rowcount` and `aria-colcount` set to full totals; rows carry `aria-rowindex`, cells `aria-colindex`, so screen readers announce position in the full data set, not the window.
- Exactly one cell is tabbable. Arrow keys, Home and End, Ctrl+Home and Ctrl+End, and PageUp and PageDown move focus. Enter or F2 starts editing, Escape cancels, Space toggles row selection.
- The focused row is kept rendered even when scrolled out of the window, so focus is never lost.
- Sort changes and selection counts are announced with `announce()`.

**Feature modules** (each implements `GridFeature` and hooks into model, header, cell and keyboard)

| Feature | Loaded when | Phase |
| --- | --- | --- |
| Sorting | Always (core) | P1 |
| Selection | `selection` is not `none` (core) | P1 |
| Filtering | Any column has `filter` | P1 |
| Column resize | `resizable` on the grid | P1 |
| Column reorder and pinning UI | `reorderable` on the grid | P1 |
| Inline editing | Any column is `editable` | P1 |
| CSV export | `exportCsv()` is called | P1 |
| Tree data and grouping | `treeData` is set | P2 |
| Variable row heights | `rowHeight: 'auto'` | P2 |

As built (P2-04, P2-05, RFC-0033): sorting and selection are in the grid module (core, as the table says). Filtering is `data-grid/filtering.ts`, imported on demand when a column has `filter`; it renders a filter row (the second header row) of native controls and reads filters back from them, while the grid keeps the state, the cancelable `ui-filter-change` and the keyboard (Enter or F2 edits a filter cell, Escape leaves, following the APG's widgets-in-cells rule). The feature modules are plain functions the grid calls, not a `GridFeature` interface yet: with two features the interface would be speculative; it is the shape to extract when resize and reorder (P2-06, P2-07) land. A set filter picked in the row is one value (no popup yet); several come from `filters`. Besides sort and selection count, the filtered row count is announced.

As built (P2-06, RFC-0033): column resize is `data-grid/column-resize.ts`, imported when `resizable` is set; it follows one pointer drag of a header's edge handle (pointer capture, listeners only while dragging). The keyboard equivalent is Alt+ArrowLeft and Alt+ArrowRight on a header (16 px, mirrored in RTL). The user's widths are the `columnWidths` property (the model's `GridState.columnWidths`), reported by a cancelable `ui-column-resize` (`{ column, width, columnWidths }`), an event this section's list did not name; the new width is announced. The grid loads feature modules through one internal loader keyed by feature; a public `features: GridFeature[]` option is still not needed, since every feature in the table is switched on by a property or method.

As built (P2-07, RFC-0033): reorder and pinning are two on-demand modules, `data-grid/column-reorder.ts` (a header drag within its pinned group, `reorderable`) and `data-grid/column-menu.ts` (a column menu per header, `reorderable` or `resizable`: move left or right, pin to either edge, unpin, and wider or narrower as the non-drag alternative for resize, WCAG 2.5.7). Alt+Shift+ArrowLeft/ArrowRight moves a column and Alt+ArrowDown opens the menu. State is `columnOrder` and `columnPinning` with one cancelable `ui-column-move` (`{ column, columnOrder, columnPinning }`), also not in the events list above. The menu is a `popover="auto"` that every header's menu button targets with `popovertarget`, placed with CSS anchor positioning (core's fallback positioner where it is missing); it does not use `OverlayController`, which is built around a host `open` property and `ui-open`/`ui-close` events that an internal menu does not have. Size: codegen measures each module a component loads with `import()` in an entry of its own (3 kB budget) and leaves it out of the component's entry and of "all components together", so the 20 kB grid budget is the core this section means, and the page total counts only what loads eagerly ([codegen.md](../docs/contributing/codegen.md)).

As built (P2-08, RFC-0033): inline editing is `data-grid/editing.ts`, imported when a column is `editable`. Enter, F2 or a double click on an editable cell opens a native input (number or text, by the value's type); Enter commits, Escape cancels, focus leaving commits. `ui-cell-edit-commit` (`{ row, key, column, index, value, oldValue }`) fires only for a changed value; unless cancelled the grid writes `row[field ?? id]` (not for accessor-only columns) and re-runs the client pipeline. In editable columns Enter and the double click edit rather than fire `ui-row-activate`; cells that cannot be edited carry `aria-readonly`.

As built (P2-09, RFC-0033): `exportCsv(options?)` is a grid method returning `Promise<string>`; it imports the model's `csv.js` on the first call and serialises the model's result (all rows across pages, the visible columns in display order, `format` applied, RFC 4180, formula guard on). `filename` also downloads the file through a Blob URL. Codegen's lazy-module size entries also cover `import()` of a subdirectory module (`./model/csv.js`).

As built (P2-10, RFC-0033): `dataSource` puts the grid in the model's server mode; setting or clearing it creates a new model and carries the state over. The rendered window is reported to the model in `update()` (after the virtualiser's `hostUpdate`, before render), and the model requests the window plus one window of overscan, debounced 100 ms, aborting superseded requests. Rows still loading render as placeholders, the grid is `aria-busy` while loading and `aria-rowcount` is `-1` until the first total. Selection in server mode is by key only: the `{ mode: 'all', except }` form above stays in the model, since `selected` is a key list (open question in RFC-0033). `exportCsv()` fetches the whole result in one request. Disconnecting destroys the server model; connecting creates it again.

**Framework cell renderers:** `renderCell(cellEl, row)` lets adapters mount framework components into cells. The React adapter uses `createRoot` with a pooled root per recycled cell, the Angular adapter uses `ViewContainerRef.createEmbeddedView` with a template, and Vue uses `render()`. Each returns a cleanup that runs when the slot is recycled. Plain `format` is preferred for speed and is the documented default.

**Selection in server mode:** stored as `{ mode: 'some', keys }` or `{ mode: 'all', except }`, so "select all 2 million rows" needs no row data.

**Build or wrap (Phase 0 spike S6):** the model interface (`GridModel`) is implemented once in-house, as a minimal sort, filter and paginate engine, and once over `@tanstack/table-core`. Both run against the same model test suite; size, speed and feature fit decide.

As built (P2-01): the model lives in `packages/components/src/data-grid/model/` (not a separate package: it ships inside `@heliumui/ui`, is imported only by `ui-data-grid`, and the Node project runs `data-grid/model/**/*.test.ts`). `GridModel` holds the frozen `GridState` (sort, filters, selection, pagination, viewport, column order, visibility, pinning, widths); `createRowPipeline()` memoises filter → sort → page → window → column layout on input identity, and a stage that does nothing returns its input array so the next memo still hits. `ServerRowSource` implements server mode (debounced, aborted, superseded responses dropped). The selection mode can change after creation (`setSelectionMode`; `single` keeps the first selected row). The engine contract (26 tests), model, server and stage tests run in Node at 100% lines.

## 20. Patterns for other complex components

The remaining complex components reuse the same building blocks: overlay, roving focus, typeahead, form mixin and localisation. Each follows the placement rule in section 12. These are the decisions that differ per component.

| Component | Structure | Focus model | Key decisions |
| --- | --- | --- | --- |
| Select (`ui-select`) | Light-DOM `ui-option` children slotted into a shadow listbox panel | APG select-only combobox: focus moves into the listbox while it is open (roving), returns to the trigger on close | Avoids `aria-activedescendant` across shadow roots; typeahead on the closed trigger changes the value directly |
| Combobox (`ui-combobox`) | `options` data property rendered inside the shadow root; optional `loadOptions(query, signal)` for async | Focus stays in the text input; `aria-activedescendant` by ID within the same shadow root | Virtualised past 100 options; 150 ms debounce; `free-text` attribute allows values outside the list |
| Multi-select | Combobox plus chips in the field | As combobox; Backspace removes the last chip | Form value is `FormData` with repeated entries |
| Menu (`ui-menu`) | Host and `ui-menu-item` children get roles through `ElementInternals` (`menu`, `menuitem`, `menuitemcheckbox`, `menuitemradio`) | Roving tabindex, typeahead, ArrowRight opens a submenu (mirrored in RTL) | Submenus nest inside the parent panel (section 11) |
| Tabs (`ui-tabs`) | Light-DOM `ui-tab` and `ui-tab-panel` siblings; IDs generated if missing | Roving tabindex across tabs; `activation="manual"` option | `aria-controls` and `aria-labelledby` are set between light-DOM siblings in one tree |
| Date picker | `ui-input`-style field plus a calendar grid in a popover | Typing works without opening; the calendar uses the APG grid pattern | Parsing from `formatToParts` patterns; `isDateDisabled(date)` callback; ISO value |
| Date range picker | Two-month calendar and a preset list | Range hover preview; Escape clears the in-progress range | Value as `start` and `end`; presets are data |
| Toast | `toast({ message, variant, action, duration })` returns a handle; a lazily created `ui-toast-region` in the top layer | Toasts never steal focus; F6 or a documented shortcut moves to the region | At most 3 visible; timers pause on hover and focus; toasts with actions do not auto-dismiss, per WCAG 2.2.1 timing; while a modal is open the region lives inside it, so it stays interactive (section 11) |
| File upload | Hidden native `input type=file` plus drop zone | Drop zone is a button; Enter or Space opens the picker | `accept` and `max-size` validated before upload; upload is the app's job through an `upload(file, onProgress, signal)` callback |
| Tree (`ui-tree`) | Light-DOM `ui-tree-item` with nested items | APG tree: roving focus, typeahead, `*` expands siblings | `ui-load-children` event with a promise for lazy branches |
| Tooltip | Manual popover anchored to the slotted trigger | Shows on hover after 500 ms and on keyboard focus; never on touch | Description only, never the name (section 12) |

As built (P2-29, RFC-0056): `ui-tree-item` writes `role="treeitem"`, `aria-level`, `aria-expanded` (branches), `aria-selected` (selectable trees), `aria-disabled` and `aria-busy` as host attributes; its children are slotted into a `role="group"` in its shadow root, and the `tree` role is on a wrapper in the tree's shadow root. Items are named from their content (the label row); Chromium and Playwright leave the nested group out of the name, and an `aria-label` copy failed axe's `label-content-name-mismatch` on branches. The tree drives `RovingTabindexController` over the visible items (its `#itemOf` now picks the innermost item, for nesting) and `TypeaheadController`; ArrowLeft/ArrowRight are mirrored by `:dir(rtl)`. Lazy branches: a `lazy` item's first expand fires a cancelable `ui-load-children` instead of `ui-open`; the item is expanded and `loading` until child items are slotted, `lazy` is cleared, or the promise given to `detail.waitUntil()` settles (rejected collapses it). Selection is the items' `selected` with a cancelable `ui-selection-change` on the tree.

As built (P1-20, RFC-0021): `ui-select` also accepts `ui-option-group` (a labelled `group` of options), and Home, End and the arrow keys on the closed button open the list. It does not virtualise: its options are light-DOM elements the app renders, which `VirtualizerController` cannot window, so very long lists belong in `ui-combobox`, and the `select-open-10k` benchmark (section 25) applies to the combobox instead. The required check is a hidden `<select required>` in the shadow root, so the message is the browser's.

As built (P2-15, RFC-0037): because focus stays in the input, axe's `scrollable-region-focusable` rule flags the open, scrolling `ui-combobox` list. The maintainer accepted a scoped exception: the combobox (and multi-select) stories turn off that one rule, rather than making the list a tab stop, which would break the APG pattern. The screen-reader pass must confirm that the active option is announced and scrolled into view.

As built (P2-16, RFC-0040): `ui-multi-select` extends the same `ComboboxBase` and renders its chips in its own template (no nested `ui-tag`), before the text input in the `field` part. The model is `values` (`@model values change`; `defaultValues` for reset); the inherited string `value` is unused, as in `ui-checkbox-group`. Enter or a click toggles an option and the list stays open; arrow keys do not move between chips; chip remove buttons ("Remove <label>") have `tabindex="-1"`, so the field is one tab stop, and `focus()` targets the input rather than the first remove button that `delegatesFocus` would pick. The input is described by a hidden count (`selectedCount`) before the hint and error; a missing required value reads `selectAtLeastOne`. A disabled field's chips carry `aria-disabled="true"`, so they count as inactive (WCAG 1.4.3) like the disabled native input.

As built (P1-27, RFC-0028): `ui-tabs` puts its `tablist` role on a wrapper in its shadow root around a `tab` slot; each `ui-tab` adds `slot="tab"` to itself when it has none (server-rendered pages write it, for Full SSR). Tabs and panels pair by `value`, else by position, and `value` on `ui-tabs` is the selected tab's value (its index when it has none). Roles and `aria-*` are host attributes, as for `ui-radio`. Selection fires a cancelable `ui-change`. Overflow scrolls the tab list with pointer-only scroll buttons (`aria-hidden`), shown through `:state(overflow)` from `ResizeController`; lazy panels are a `<template>` child stamped on first show.

As built (P1-28, RFC-0029): `ui-details` renders a native `<details>`/`<summary>` in its shadow root (a single native control, `delegatesFocus`), so the name and expanded state are native and find-in-page opens it; the user's toggle goes through a cancelable `ui-open`/`ui-close`. `ui-accordion` stacks `ui-details` children with no role of its own, closes the others in single mode (the native `name` grouping does not cross shadow roots), and adds the APG arrow, Home and End keys between summaries without a roving tabindex.

As built (P2-33, RFC-0052): `ui-breadcrumbs` renders `<nav aria-label>` and a `role="list"` wrapper around the default slot; each `ui-breadcrumb-item` writes `role="listitem"` as a host attribute and renders its own link (or text), separator (a `/`: core's `chevronEnd` would put the base runtime at its 7 kB limit, an inline SVG the entry over 1.5 kB) and `aria-current="page"` when it is the last item. `max-items` collapses the middle items: the trail sets `hidden` on them (as `ui-tabs` on panels) and the first item renders the "…" button, so its tab order matches its place; the button is named by `expand-label` or the hidden pages' names (no translation key). Links, separators and the landmark are server-rendered; the list roles, the current-page mark and collapsing apply after hydration (section 18 lists breadcrumbs as Full).

As built (P2-34, RFC-0053): `ui-side-nav` follows the APG disclosure navigation pattern, not a tree: a `role="list"` wrapper (inside `<nav aria-label>` only when `label` is set, so it adds no second landmark in `ui-app-shell`'s `nav` slot), `ui-side-nav-item` links (`current` → `aria-current="page"`, set by the app) and `ui-side-nav-group` disclosures (native button with `aria-expanded`, nested `role="list"`, cancelable `ui-open`/`ui-close` on user toggles), roles as host attributes. No arrow keys (optional in the pattern). `collapsed` is an icon rail: names visually hidden, kept as accessible names and `title` tooltips; the navigation pushes the state to its items (`@internal _rail`).

As built (P2-35, RFC-0054): `ui-stepper` shows the steps only; the app shows the current step's content. A `role="list"` of `ui-step` buttons (`aria-current="step"`), `status` (`complete`/`error`) set by the app and said in the step's description (no localize keys: core localize is at its budget), `linear` disables steps after the first incomplete one. The validation hook is the cancelable `ui-change` on user moves; `next()`/`previous()` move from code without events. No roving tab index (no APG pattern; each step is a tab stop).

As built (P2-12, RFC-0034): `ui-calendar` renders each month as a native `<table role="grid">` in its shadow root, cells named by the full date with `aria-selected`, `aria-current="date"` and `aria-disabled`, one tabbable cell (roving tabindex inside the shadow root, as the APG example, rather than `aria-activedescendant`), six rows always, adjacent-month days left empty. The grid, its keys and its styles are a controller, `CalendarView` (`packages/components/src/calendar/calendar-view.ts`), that the date pickers render in their own shadow roots (no nested `<ui-calendar>`). It lives in the components package, budgeted with `ui-calendar`, rather than in core, because the shared runtime has no room for it (11.28 of 12 kB). Focus moves into the grid only after a key press in it or `focus()`, never on a plain re-render.

As built (P2-13, P2-14; RFC-0035, RFC-0036): both pickers share an abstract `DateField` class (`packages/components/src/date-picker/date-field.ts`: the text input, the calendar button, the `popover="auto"` dialog anchored with two physical `anchor()` insets mirrored for RTL, `OverlayController`, typed text read on Enter or blur) and render `CalendarView` in their own shadow root. Validity mirrors hidden native `<input type="date">` elements (one for the date picker, one per end for the range picker), so `required`, `min` and `max` messages are the browser's; unreadable text and unavailable days are translated custom errors (`invalidDate`, `dateUnavailable`). The range picker's model is one ISO 8601 interval string (`2026-11-26/2026-12-03`) with read-only `start` and `end`, so the generated adapters bind it like any `@model value change` control; the form value and restore state follow section 10 (`<name>-start`/`<name>-end`, both empty strings when there is no range; a JSON pair). Its first calendar pick fires nothing, Escape clears a started range before it closes, and days between the ends may be unavailable. The core date helpers made the shared runtime exceed 12 KB; ADR-013 was amended to 13 KB (section 25).

**Shared rules across these components**

- Any list over 100 items uses `VirtualizerController`.
- Async loading always takes an `AbortSignal`, and the newest request wins.
- Every user-visible string goes through `LocalizeController`.
- Every open/close transition emits `ui-open` and `ui-close` from `OverlayController`.

## 21. Testing implementation

One Vitest 4 configuration runs three projects: Node tests for pure logic, browser tests for components in three engines, and every Storybook story as a test. In Vitest 4 the Playwright provider is its own package, `@vitest/browser-playwright`, passed as `provider: playwright()` ([Vitest docs](https://vitest.dev/guide/browser/playwright)). Playwright runs the separate cross-framework end-to-end suite.

**`vitest.config.ts` (root)**

```ts
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';

const browser = (instances: { browser: 'chromium' | 'firefox' | 'webkit' }[]) => ({
  enabled: true, headless: true, provider: playwright(), instances,
});

export default defineConfig({
  test: {
    coverage: {
      provider: 'istanbul',                 // works in all three engines
      include: ['packages/*/src/**/*.ts'],
      exclude: ['**/*.stories.ts', '**/generated/**'],
      thresholds: { lines: 90, branches: 85 },
    },
    projects: [
      { test: { name: 'node', environment: 'node',
          include: ['packages/{tokens,codegen}/**/*.test.ts', 'packages/components/src/data-grid/model/**/*.test.ts'] } },
      { test: { name: 'browser', include: ['packages/{core,components}/src/**/*.test.ts'],
          exclude: ['**/data-grid/model/**'], setupFiles: ['tools/test/setup.ts'],
          browser: browser([{ browser: 'chromium' }, { browser: 'firefox' }, { browser: 'webkit' }]) } },
      { plugins: [storybookTest({ configDir: 'apps/docs/.storybook' })],
        test: { name: 'storybook', setupFiles: ['apps/docs/.storybook/vitest.setup.ts'],
          browser: browser([{ browser: 'chromium' }]) } },
    ],
  },
});
```

**Test helper and an example test**

```ts
// tools/test/fixture.ts
export async function fixture<T extends HTMLElement>(tpl: TemplateResult): Promise<T> {
  const host = document.createElement('div');
  document.body.append(host);
  render(tpl, host);
  const el = host.firstElementChild as T & { updateComplete?: Promise<unknown> };
  await el.updateComplete;
  return el;
}
```

```ts
// input.test.ts
import { expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';

test('participates in forms and shows errors only after interaction', async () => {
  const form = await fixture<HTMLFormElement>(html`
    <form><ui-input name="email" type="email" label="Email" required></ui-input></form>`);
  const input = page.getByRole('textbox', { name: 'Email' });

  await expect.element(input).not.toHaveAttribute('aria-invalid', 'true');   // no error before interaction
  expect(form.checkValidity()).toBe(false);

  await userEvent.type(input, 'ada@example.com');
  expect(new FormData(form).get('email')).toBe('ada@example.com');

  form.reset();
  expect(new FormData(form).get('email')).toBe('');
});
```

Role-based locators prove accessible names compute through the shadow root; tests never reach into `shadowRoot` internals except to assert parts.

**Storybook stories as tests**

- Each story renders, and its `play` function (if any) runs as an interaction test.
- The a11y addon runs axe on every story with `parameters.a11y.test = 'error'`, so violations fail the run \[NFR-A11Y-9\].
- Theme and density globals are swept in CI by running the storybook project once per theme, set by an environment variable read in `preview.ts`.

**Visual regression**

- `await expect(page.getByTestId('story-root')).toMatchScreenshot()` on every story × light/dark × LTR/RTL, plus forced colours for a subset.
- As built: the visual suite shoots variant panels rather than every story (`visual/reference.visual.test.ts`), and forced colours are `visual/forced-colors.visual.test.ts` (13 panels, light theme, LTR). Engines without forced-colours emulation skip it and have no baselines for it.
- Screenshots are taken inside the official Playwright Docker image so fonts and anti-aliasing match on every machine; baselines are committed per engine. Chromium runs with `--disable-partial-raster`, without which consecutive captures alternate between two images (spike S8, ADR-010).
- A PR label `update-snapshots` triggers a workflow that regenerates baselines and pushes a commit for review.
- Chromatic is the alternative if the team prefers a hosted review UI (open decision).

**Cross-framework end-to-end** (Playwright Test, `e2e/`)

One spec file per scenario runs against each playground through Playwright projects (`react18`, `react19`, `next`, `angular`, `angular-zoneless`, `vue`, `html-cdn`). All playgrounds render the same scenario pages with the same test IDs, so one spec covers every framework.

**Other test types**

| Type | Tool | Example |
| --- | --- | --- |
| Keyboard maps | `testKeyboardMap()` helper | Every entry in `tabsKeyboard` replayed and asserted |
| Type tests | `expect-type` in `*.test-d.ts` | React `Input` props accept `onInput` and reject unknown props |
| SSR | Node render + browser hydrate (section 18) | No hydration-mismatch warnings |
| Memory | Playwright + Chrome DevTools Protocol heap snapshots (nightly) | 1,000 dialog open and close cycles leave heap within 5% |
| Benchmarks | Tachometer (section 25) | Render 1,000 buttons vs `main` |

**Flakiness policy:** no retries locally; one retry in CI with a flaky-test report. A test that flakes twice in a week is quarantined with an owner and a deadline.

## 22. Storybook implementation and Vercel deployment

`apps/docs` is a Storybook 10 app on the Web Components + Vite framework. Stories live next to components; docs pages are MDX in `apps/docs/docs`. Args, controls and API tables come from the manifest, so a story file stays short.

**`.storybook/main.ts`**

```ts
import type { StorybookConfig } from '@storybook/web-components-vite';

const config: StorybookConfig = {
  framework: '@storybook/web-components-vite',
  stories: ['../docs/**/*.mdx', '../../../packages/components/src/**/*.stories.ts'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
  staticDirs: ['../public'],
  core: { disableTelemetry: true },
};
export default config;
```

**`.storybook/preview.ts`**

```ts
import { setCustomElementsManifest } from '@storybook/web-components';
import manifest from '@acme/ui/custom-elements.json';
import '@acme/tokens/all.css';
import '@acme/ui/styles/global.css';

setCustomElementsManifest(manifest);

export default {
  globalTypes: {
    theme:   { toolbar: { title: 'Theme', items: ['light', 'dark', 'high-contrast'] } },
    density: { toolbar: { title: 'Density', items: ['compact', 'comfortable', 'spacious'] } },
    dir:     { toolbar: { title: 'Direction', items: ['ltr', 'rtl'] } },
    locale:  { toolbar: { title: 'Locale', items: ['en', 'de', 'ar', 'pseudo'] } },
  },
  initialGlobals: { theme: 'light', density: 'comfortable', dir: 'ltr', locale: 'en' },
  decorators: [(story, { globals }) => {
    const root = document.documentElement;
    root.dataset.uiTheme = globals.theme;
    root.dataset.uiDensity = globals.density;
    root.dir = globals.dir;
    root.lang = globals.locale === 'pseudo' ? 'en-XA' : globals.locale;
    return story();
  }],
  parameters: { a11y: { test: 'error' }, controls: { expanded: true } },
  tags: ['autodocs'],
};
```

**A story file**

```ts
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { expect, userEvent } from 'storybook/test';
import '@acme/ui/button';

const { args, argTypes, template } = getStorybookHelpers('ui-button');

export default { title: 'Actions/Button', component: 'ui-button', args, argTypes, render: (a) => template(a, 'Save') };

export const Primary = { args: { variant: 'primary' } };
export const Loading = {
  args: { variant: 'primary', loading: true },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: /save/i });
    await userEvent.click(button);
    await expect(button).toHaveAttribute('aria-busy', 'true');
  },
};
```

**Custom doc blocks** (in `apps/docs/blocks`)

| Block | What it renders | Data source |
| --- | --- | --- |
| `<FrameworkTabs>` | The current story as HTML, React, Angular and Vue code | Story args + manifest (`@model`, events) |
| `<ApiTables>` | Properties, attributes, events, slots, parts, CSS properties, states, methods | Manifest |
| `<KeyboardTable>` | Key map | The component's exported keyboard map |
| `<StatusBadge>` and `<SizeBadge>` | Stability and size | `@status` tag; `size-report.json` from CI |
| `<TokenTable>` | Tokens with live swatches and contrast ratios | `tokens.docs.json` |

**Docs page template** (`parameters.docs.page`): overview, playground, variants, framework tabs, API tables, accessibility, do and don't, related components, changelog. A CI script fails if a component has no MDX page or is missing a required section.

**Vercel deployment**

- Git integration builds a **preview** for every PR (`turbo-ignore` skips unaffected PRs).
- **Production** is deployed only by the release workflow with the Vercel CLI (`vercel deploy --prebuilt --prod`), so docs never get ahead of npm. Automatic production deploys from `main` are turned off in `vercel.json`.
- A separate Vercel project per previous major (`docs-v1` on `release/v1`) serves versioned docs \[FR-DOCS-5\]. As built (R-11): the release workflow's `docs` job maps the branch to a GitHub environment (`main` → `production-docs`, `release/v1` → `docs-v1`) whose `VERCEL_PROJECT_ID` picks the project, `docs-deploy.yml` takes that environment as an input, and `vercel.json` also turns off Git deploys from `release/v*`. Setup steps: [docs-site.md](../docs/contributing/docs-site.md#versioned-docs).
- A CI script fails when a component has no page or its page is incomplete (`apps/docs/scripts/check-mdx.ts`, part of `pnpm lint`). As built (R-11) it also checks that the badges, framework tabs and API tables cover the page's own elements (API tables for every element), that each element has `@status`, `@size` and `@ssr`, that "Accessibility" publishes a key map (`<KeyboardTable>`, required when the component exports a map, or a `**Keyboard:**` point) and at least two more points, that "Variants" shows a story, that "Do and don't" has both, that "Related components" names one. A page with a TODO is a draft, allowed only for an `experimental` component (the scaffold writes TODOs); the content checks wait until its TODOs are gone.

```json
{
  "framework": null,
  "installCommand": "pnpm install --frozen-lockfile",
  "buildCommand": "pnpm turbo run build-storybook --filter=docs",
  "outputDirectory": "storybook-static",
  "ignoreCommand": "npx turbo-ignore",
  "git": { "deploymentEnabled": { "main": false } },
  "headers": [
    { "source": "/assets/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
    { "source": "/(.*)", "headers": [{ "key": "X-Content-Type-Options", "value": "nosniff" }, { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }] }
  ]
}
```

Vercel secrets (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`) live in a GitHub environment `production-docs` that requires a release approval.

## 23. CI/CD workflows

Six GitHub Actions workflows implement the PRD's automation. Pull-request CI targets 15 minutes or less at the 90th percentile; it gets there with Turborepo affected-only tasks, remote cache, and browser tests sharded across jobs.

| Workflow | Trigger | Purpose |
| --- | --- | --- |
| `ci.yml` | Pull request, merge queue | All required checks |
| `release.yml` | Push to `main` | Version PR, npm publish, docs production deploy |
| `nightly.yml` | Cron, 02:00 UTC | Full browser and framework matrix, full visual suite, memory and benchmark trends |
| `visual-update.yml` | PR label `update-snapshots` | Regenerate screenshot baselines in Docker and push a commit |
| `snapshot.yml` | PR label `publish-snapshot` | Publish `0.0.0-pr-<n>-<sha>` under the `pr-<n>` tag for testing in real apps |
| `security.yml` | Pull request + weekly | CodeQL, dependency review, OpenSSF Scorecard |

**`ci.yml` (abridged)**

```yaml
name: CI
on: { pull_request: {}, merge_group: {} }
concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }
permissions: { contents: read, pull-requests: write }
env:
  TURBO_TOKEN: ${{ secrets.TURBO_TOKEN }}
  TURBO_TEAM: ${{ vars.TURBO_TEAM }}

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with: { fetch-depth: 0 }               # turbo --affected needs history
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v5
        with: { node-version-file: .nvmrc, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm turbo run build codegen lint typecheck --affected
      - run: git diff --exit-code               # generated files must be committed
      - run: pnpm changeset status --since=origin/main
      - run: pnpm turbo run test --affected -- --project=node

  browser-tests:
    needs: verify
    runs-on: ubuntu-latest
    container: mcr.microsoft.com/playwright:v1-noble   # pin the exact tag at kickoff
    strategy:
      fail-fast: false
      matrix: { engine: [chromium, firefox, webkit], shard: [1/3, 2/3, 3/3] }
    steps:
      # checkout, pnpm, node, install, build as above
      - run: pnpm vitest run --project=browser --browser=${{ matrix.engine }} --shard=${{ matrix.shard }} --coverage
      - uses: actions/upload-artifact@v4
        with: { name: coverage-${{ matrix.engine }}-${{ strategy.job-index }}, path: coverage }

  stories:
    needs: verify
    runs-on: ubuntu-latest
    container: mcr.microsoft.com/playwright:v1-noble
    steps:
      - run: pnpm vitest run --project=storybook          # interaction + axe + screenshots

  e2e-frameworks:
    needs: verify
    runs-on: ubuntu-latest
    strategy: { matrix: { project: [react19, next, angular, vue, html-cdn] } }
    steps:
      - run: pnpm playwright test --project=${{ matrix.project }}

  quality-gates:
    needs: verify
    runs-on: ubuntu-latest
    steps:
      - run: pnpm size-limit --json > size.json          # a size action posts the PR diff comment
      - run: pnpm turbo run publint attw api-diff check-contrast
      - run: pnpm tsx tools/coverage-merge.ts --min-lines 90 --min-branches 85
```

Vercel builds the Storybook preview through its Git integration, in parallel with these jobs. Branch protection requires `verify`, `browser-tests`, `stories`, `e2e-frameworks` and `quality-gates`.

**`release.yml`**

```yaml
name: Release
on: { push: { branches: [main] } }
concurrency: release
permissions:
  contents: write          # tags, GitHub release, version PR
  pull-requests: write
  id-token: write          # npm trusted publishing (OIDC) and provenance

jobs:
  release:
    runs-on: ubuntu-latest
    environment: npm-release
    outputs: { published: ${{ steps.changesets.outputs.published }} }
    steps:
      - uses: actions/checkout@v5
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v5
        with: { node-version: 24, cache: pnpm }   # no registry-url: keeps NODE_AUTH_TOKEN unset
      - run: npm install -g npm@latest            # trusted publishing needs npm 11.5.1+
      - run: pnpm install --frozen-lockfile
      - run: pnpm turbo run build codegen
      - id: changesets
        uses: changesets/action@v1
        with:
          version: pnpm changeset version
          publish: pnpm release                    # tools/release.ts, see section 24
          title: 'chore: version packages'
        env: { GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }} }

  docs:
    needs: release
    if: needs.release.outputs.published == 'true'
    environment: production-docs
    runs-on: ubuntu-latest
    steps:
      # checkout, pnpm, node and install steps as above
      - run: npx vercel pull --yes --environment=production --token=${{ secrets.VERCEL_TOKEN }}
      - run: npx vercel build --prod --token=${{ secrets.VERCEL_TOKEN }}
      - run: npx vercel deploy --prebuilt --prod --token=${{ secrets.VERCEL_TOKEN }}
```

Trusted publishing requires npm CLI 11.5.1 or later and Node 22.14 or later, and the job must have `id-token: write` ([npm docs](https://docs.npmjs.com/trusted-publishers)). Provenance is produced automatically from the OIDC identity. Do not set `NODE_AUTH_TOKEN`: setting `registry-url` on `setup-node` injects a token that overrides the OIDC exchange ([write-up](https://dev.to/acartag7/npm-trusted-publishing-with-github-actions-oidc-what-the-docs-dont-tell-you-scoped-packages-2955)). Each package is linked to this repository and workflow once on npmjs.com.

## 24. Release engineering and versioning

All published packages share one version number (Changesets "fixed" group). Users and support only need to know "we are on 1.4.2", and an adapter can never be out of step with the components it wraps.

**`.changeset/config.json`**

```json
{
  "$schema": "https://unpkg.com/@changesets/config/schema.json",
  "changelog": ["@changesets/changelog-github", { "repo": "acme/ui" }],
  "commit": false,
  "fixed": [["@acme/ui", "@acme/ui-core", "@acme/tokens", "@acme/icons", "@acme/ui-react", "@acme/ui-angular", "@acme/ui-vue"]],
  "access": "public",
  "baseBranch": "main",
  "updateInternalDependencies": "patch",
  "ignore": ["docs", "playground-*", "benchmarks"]
}
```

**Publish script (`tools/release.ts`)**

1. For each public package, run `pnpm pack`. This replaces `workspace:*` ranges with real versions in the tarball.
2. Run `npm publish <tarball> --access public` with npm 11.5.1+, so the OIDC exchange and provenance come from npm itself. Phase 0 spike S5 dry-runs this, including whether `pnpm publish` alone supports trusted publishing.
3. Skip versions already on the registry, so a re-run after a partial failure is safe.
4. Print `New tag: <name>@<version>` for each publish, so `changesets/action` creates Git tags and GitHub releases.
5. Compute SRI hashes for `cdn/**` into `cdn/sri.json` before packing, and attach a CycloneDX SBOM (generated with `cdxgen`, which supports pnpm) to the GitHub release.

**Channels**

| Channel | npm dist-tag | Source | Use |
| --- | --- | --- | --- |
| Stable | `latest` | Version PR merged on `main` | Production |
| Prerelease | `next` | `changeset pre enter next` on the `next` branch | Majors and large features |
| PR snapshot | `pr-<number>` | `snapshot.yml` label | Try a fix in a real app before merge |
| LTS | `v1-lts` | `release/v1` branch with its own Changesets flow | Previous major, 12 months of fixes |

As built (R-12 prep): `tools/release` takes a prerelease's dist-tag from its first identifier, so the v1.0 release candidate (`changeset pre enter rc` on the `next` branch, versions `1.0.0-rc.N`) publishes under `rc` and leaves `next` free; pre mode is exited on a branch merged into `main`, so `1.0.0` itself is published from `main`. Runbook and entry criteria (`pnpm release:readiness`): docs/contributing/release-candidate.md.

**Semver enforcement**

`tools/api-diff.ts` downloads `custom-elements.json` from the latest published `@acme/ui` and compares it with the PR's manifest:

| Change | Minimum bump |
| --- | --- |
| Removed or renamed tag, property, attribute, event, slot, part, CSS property or state | Major |
| Changed type that narrows accepted values; changed default | Major |
| New component, property, event, slot, part or CSS property | Minor |
| Description or internal change only | Patch |

The check fails if the PR's changesets request a smaller bump than the diff needs. A maintainer can override with a reviewed `api-diff-override` label.

**Deprecations and migrations**

- `@deprecated` in JSDoc flows to the manifest, the docs badge and the adapters' type comments.
- `deprecatedProperty(this, 'old', 'new')` from core warns once per page in dev builds.
- Each major ships codemods in `@acme/codemods` (ast-grep rules for HTML, JSX, Angular and Vue templates), run with `npx @acme/codemods v2`.

**Version stamping:** `__VERSION__` is set at build time from `package.json` and exposed as `UiElement.version` and in the global version set (section 13).

## 25. Performance engineering

Performance is enforced by three automated measurements: bundle size per entry point on every PR, render benchmarks against `main` on every PR, and runtime traces nightly. Budgets come from the PRD \[NFR-PERF-1..5\]; this section defines how each is measured.

**Size budgets in practice** (`.size-limit.json`, generated from the manifest; brotli, esbuild bundling)

```json
[
  { "name": "runtime (lit + base core used by components)", "path": "packages/components/generated/size/runtime.js", "limit": "7 kB" },
  { "name": "@acme/ui-core/overlay (shared controller, incremental)", "path": "packages/components/generated/size/core-overlay.js",
    "ignore": ["lit"], "limit": "2 kB" },
  { "name": "shared runtime (lit + all core used by components)", "path": "packages/components/generated/size/shared.js", "limit": "13 kB" },
  { "name": "ui-button (incremental)", "path": "packages/components/dist/button/define.js",
    "ignore": ["lit", "@acme/ui-core"], "limit": "1.5 kB" },
  { "name": "ui-select (incremental)", "path": "packages/components/dist/select/define.js",
    "ignore": ["lit", "@acme/ui-core"], "limit": "4 kB" },
  { "name": "ui-data-grid core (incremental)", "path": "packages/components/dist/data-grid/define.js",
    "ignore": ["lit", "@acme/ui-core"], "limit": "20 kB" },
  { "name": "all P0 together", "path": "tools/size/p0-entry.js", "limit": "45 kB" },
  { "name": "tokens: light theme", "path": "packages/tokens/dist/light.css", "limit": "6 kB" }
]
```

- Per-component limits come from a `size` tier in the component's JSDoc (`@size simple|medium|complex|grid`), so the generator writes the right budget: simple 1.5 KB, medium 4 KB, complex 8 KB (date picker, combobox) and grid 20 KB, which only the data grid core uses (PRD NFR-PERF).
- The runtime is split \[ADR-013\]: the **base runtime** (Lit plus `UiElement`, `define`, `FormAssociated`, `HasSlotController`, glyphs and style helpers, as the components import them) has the 7 KB budget; **each other core module** (overlay, localise, presence, announcer, roving focus, typeahead, virtualiser) is a shared controller with its own entry and a 1.5 KB budget (overlay 2 KB); the **shared runtime** (Lit plus every core binding the components import) is capped at 13 KB (12 KB until the P2-13 amendment, for the date helpers). Codegen writes these entries from the component sources, and fails when a component imports a controller from the core root instead of its module.
- A component that imports another component's module (`ui-icon-button` uses the icon registry and sanitiser from `@acme/ui/icon`) is measured without it: that module is budgeted once, in its owner's entry (`ui-icon`), and "all components together" counts it once. Codegen adds such `../<dir>/<module>.js` imports to the importer's `ignore` list (P1-03, [codegen.md](../docs/contributing/codegen.md)).
- The size report also feeds the docs size badge (`size-report.json`).

**Render benchmarks** (Tachometer, `apps/benchmarks`)

| Benchmark | Measures | Pass rule |
| --- | --- | --- |
| `render-1000-buttons` | Time to define, render and paint 1,000 `ui-button` | ≤ 30 ms median; ≤ 5% slower than `main` |
| `form-200-fields` | Upgrade and first render of a 200-field form | No long task > 50 ms |
| `select-open-10k` | Open a select with 10,000 options (virtualised) | ≤ 50 ms to first paint of the panel |
| `dialog-cycle-100` | Open and close 100 dialogs | ≤ 5% slower than `main` |
| `grid-100k-scroll` | Scroll 100,000 × 20 grid for 5 s (Playwright trace, not Tachometer) | ≥ 58 fps average; no frame > 50 ms |

Tachometer runs each benchmark against `main` and the PR in the same CI job and browser, so machine noise cancels out. A regression past the threshold fails the `quality-gates` job. Implementation (R-07, [benchmarks.md](../docs/contributing/benchmarks.md)): the benchmark list is data in `apps/benchmarks/src/benchmarks.ts`; a regression means the whole 95% confidence interval is past +5%; the long-task rule is checked on the median run. Since R-10 absolute budgets block (the whole 95% CI over the budget), except a budget whose rule carries `budgetReportOnly` with the reason: `render-1000-buttons`, whose 30 ms is below what 1,000 minimal Lit elements cost (~56 ms in the R-10 container, native buttons ~23 ms) and stays report-only until it is measured on reference hardware (R-10 sign-off). `form-200-fields` does not force layout inside the upgrade task, so its long-task rule measures the upgrade as a real page runs it; the browser's rendering step is still in the timed region. `select-open-10k` measures `ui-combobox`, since `ui-select` does not virtualise (section 20).

**Competitor comparison** (`apps/benchmarks/compare`, every PR)

The same harness also bundles and renders the equivalent components from Web Awesome, Shoelace and Material Web (exact versions pinned in `apps/benchmarks/package.json`, bumped deliberately; one package with the benchmarks, since apps may not depend on each other, §4). For each component it reports bundle size (esbuild, minified, brotli and gzip, theme CSS excluded for every library) and the median time to create, render and lay out 1,000 instances. Results go to the job summary and a sticky PR comment, with the change against `main` for every heliumui number.

- Implementation (R-13, [benchmarks.md](../docs/contributing/benchmarks.md#competitor-comparison)): the component list is data (`apps/benchmarks/compare/src/components.ts`), render samples rotate through the libraries, "size above the tolerance" means brotli more than 1% larger, and the label is read live so a re-run picks it up. The sticky comment is posted by a `gh api` step with `GITHUB_TOKEN`; `quality-gates` is the only job with `pull-requests: write`.
- Competitor numbers are report-only: their releases move on their own schedule.
- A heliumui number that is worse than on `main` (size above the size-limit tolerance, render time more than 5% slower: the median of the PR/base ratios, measured back to back in each run, is above 1.05 and its 95% confidence interval lies wholly above 1) fails `quality-gates` unless the PR carries the `perf-regression-accepted` label with a reason in the description.
- Before GA (task R-14) the full suite runs for every comparable component and a typical page. Any metric where heliumui is not ahead is fixed or its gap explained, and the results are published on the docs site. As built (R-14): cases with children are markup per library with the same content, composites render 100 instances, the grid and the page one; property-only data (`options`, `rows`) is JSON `props`. The pinned packages have no combobox, date picker or data grid (and Material Web no tooltip), so those rows are heliumui only. Results: docs page "Benchmarks/Comparison".

**Runtime techniques** (lint rules or review checklist items)

- Derive state in `willUpdate`, not `updated`, to avoid a second render.
- Never read layout (`getBoundingClientRect`, `offsetWidth`) in `render` or `willUpdate`; read in `firstUpdated` or a `ResizeObserver` callback, batched per frame.
- Use one shared `ResizeObserver` and `IntersectionObserver` per page (`@acme/ui-core`), not one per instance.
- Add document or window listeners only while needed (open overlays, active drags), passive where possible.
- Create controllers that do heavy setup (overlay, virtualiser) on first use, not in the constructor.
- Prefer reflected attributes plus CSS over `classMap` and `styleMap` for state styling.
- Animate only `transform` and `opacity`; respect reduced-motion tokens.

**Release bundle report:** each release publishes a treemap of the CDN bundle and the per-entry size table as release assets, so growth is visible over time.

## 26. Security implementation

Security rests on three layers: code that cannot inject markup, a page-level test under a strict CSP with Trusted Types, and a supply chain with no long-lived secrets \[NFR-SEC-1..8\].

**Code rules (ESLint, errors)**

- `no-restricted-imports` bans `lit/directives/unsafe-html.js` and `unsafe-svg.js` outside the reviewed allowlist (icons, the opt-in `unsafe-html` utility).
- `no-restricted-properties` bans `innerHTML`, `outerHTML` and `insertAdjacentHTML` assignment; `no-eval` and `no-new-func` are on.
- URL-taking properties (`href`, icon `src`) are bound as attributes, which the browser treats as URLs, never as markup.

**Content Security Policy and Trusted Types**

Lit is Trusted Types aware and uses a policy named `lit-html`. The icon parser uses one more policy, `acme-ui-icons`. Component styles are constructed stylesheets, which CSP `style-src` does not block, so no `unsafe-inline` is needed. The `html-cdn` playground serves this header, and the end-to-end suite fails on any CSP violation report:

```text
Content-Security-Policy: default-src 'self'; script-src 'self' https://cdn.jsdelivr.net;
  style-src 'self' https://cdn.jsdelivr.net; img-src 'self' data:;
  require-trusted-types-for 'script'; trusted-types lit-html acme-ui-icons;
  report-uri /csp-report
```

**Fetched SVG sanitisation** (icon `src` and the CDN resolver): parse with `DOMParser` as `image/svg+xml`, keep only an allowlist of elements (`svg`, `g`, `path`, `circle`, `rect`, `line`, `polyline`, `polygon`, `ellipse`, `defs`, `clipPath`, `title`) and presentation attributes, and drop everything else, including `on*`, `href` and `style`.

**Supply chain**

| Control | Implementation |
| --- | --- |
| Install scripts | pnpm 10 blocks dependency lifecycle scripts; only allowlisted packages (`onlyBuiltDependencies`) may run them |
| Fresh-package risk | pnpm `minimumReleaseAge` and Renovate `minimumReleaseAge` hold back versions younger than 3 days |
| Publishing | npm trusted publishing (OIDC) with provenance; no npm tokens stored anywhere |
| Release approval | `npm-release` and `production-docs` GitHub environments require a maintainer approval |
| Scanning | CodeQL, dependency review on PRs, weekly OpenSSF Scorecard (target ≥ 7) |
| Licences | `license-checker` allowlist (MIT, ISC, BSD, Apache-2.0) in CI |
| SBOM | CycloneDX per release (section 24) |
| Actions pinning | Third-party actions pinned to commit SHAs; Renovate updates them |

**No telemetry:** a test greps the built `dist/` and `cdn/` for `fetch(`, `XMLHttpRequest` and `sendBeacon`; only the icon resolver may fetch, and only when the app configures it \[NFR-SEC-3\].

## 27. Developer workflow and conventions

A new engineer goes from clone to a running Storybook in under 5 minutes, and from `pnpm new:component` to a passing component skeleton in under 15 \[FR-PKG-8\].

**Daily commands**

| Command | Does |
| --- | --- |
| `corepack enable && pnpm install` | Installs the pinned pnpm and all dependencies |
| `pnpm dev` | Watches core and components, runs Storybook at `localhost:6006` |
| `pnpm new:component date-picker` | Generates the class, styles, `define.ts`, test, story, MDX page, exports entry and size tier |
| `pnpm test` | All affected tests; `pnpm vitest --project=browser --browser=chromium` for a fast loop |
| `pnpm --filter playground-angular dev` | Runs a framework playground against local builds (`workspace:*`) |
| `pnpm changeset` | Records the change type and release note |

**Component lifecycle**

1. **RFC:** a Markdown file in `docs/rfcs/` from `docs/rfcs/template.md` (ADR-0014): problem, API proposal (props, events, slots, parts, CSS properties), keyboard map, accessibility notes, size tier, alternatives.
2. **API review:** core team, Design and Accessibility approve the RFC by approving and merging its pull request (it may ship with the implementation).
3. **Build:** generated skeleton, `@status experimental`, hidden from the docs sidebar except under an "Experimental" group.
4. **Harden:** Definition of Done from the PRD, including the manual screen-reader pass.
5. **Promote:** `@status beta`, then `stable` after one minor release with no API changes.

**Git conventions**

- Trunk-based on `main`; short-lived branches; squash merge through a merge queue.
- PR titles follow Conventional Commits (`feat(select): add option groups`), checked by commitlint.
- One changeset per user-visible change; docs-only or test-only PRs use an empty changeset.

**Review checklist** (PR template)

- [ ] API matches the approved RFC; the API diff report is as expected
- [ ] No nested custom elements in templates; no new runtime dependency
- [ ] Tokens only, logical properties only, forced-colours checked
- [ ] Keyboard map exported, implemented and tested
- [ ] Size within tier; benchmarks unchanged
- [ ] Stories cover every variant and state; play functions for interactions
- [ ] Adapters regenerated and the playground scenario added
- [ ] Changeset written for consumers, not for maintainers

**Architecture decision records:** ADRs live in `docs/adr/NNNN-title.md` (MADR format). ADR-001 to ADR-007 from the PRD are written in week 1; any decision that changes this TDD gets a new ADR.

**Debugging aids:** Lit dev mode through the `development` condition; the Storybook interactions panel for `play` functions; Playwright trace files attached to failed CI browser tests.

## 28. Implementation plan

The plan follows the PRD's 24-week roadmap with 4 engineers. Phase 0 builds the platform and de-risks the eight spikes below. Phase 1 ships P0 components in four dependency-ordered waves. Phase 2 runs the data grid as its own stream beside the other P1 work.

&#91;embedded content: Workstream timeline · weeks 1–24, gates A–C and GA\]

Phase 1 waves overlap where their core modules allow. From week 13 the data grid runs as a two-engineer stream, and any slip there moves GA.

**Phase 0 spikes** (each ends in an ADR or a short report)

| Spike | Question | Decides |
| --- | --- | --- |
| S1 | Lit vs Stencil: build Button and Select in both; compare size, DX, adapter output | Authoring library (PRD open question). Done: Lit, [s1-lit-vs-stencil.md](../docs/spikes/s1-lit-vs-stencil.md), [ADR-009](../docs/adr/0009-lit-as-the-authoring-library.md) |
| S2 | Generate React, Angular and Vue adapters for Button and Input, including forms, and run them in the playgrounds | Adapter generator choices (section 15). Done: [s2-adapters.md](../docs/spikes/s2-adapters.md) |
| S3 | Scoped registries with Lit in Chrome 146 and Safari 26 | Micro-frontend guidance (section 13). Done: [s3-scoped-registries.md](../docs/spikes/s3-scoped-registries.md) |
| S4 | Anchor positioning inside Shadow DOM, nested auto popovers across shadow roots, toast-over-modal ordering | Overlay fallbacks (section 11). Done: [s4-overlays.md](../docs/spikes/s4-overlays.md) (toast region moves into the open modal) |
| S5 | Trusted publishing dry run: `pnpm pack` + `npm publish` to a test scope from Actions | Release script (section 24). Done: [s5-trusted-publishing.md](../docs/spikes/s5-trusted-publishing.md); the real publish needs npm access |
| S6 | Data grid model: in-house vs `@tanstack/table-core` against the shared model tests | Grid engine (section 19) |
| S7 | `aria-activedescendant` and element reflection across engines and screen readers | Combobox and select focus models (section 20). Done: [s7-activedescendant.md](../docs/spikes/s7-activedescendant.md) |
| S8 | Screenshot determinism for three engines in the Playwright container | Visual testing tool (section 21). Done: self-hosted Vitest, [s8-screenshot-determinism.md](../docs/spikes/s8-screenshot-determinism.md), [ADR-010](../docs/adr/0010-self-hosted-vitest-visual-tests.md) |

**Effort by epic** (person-weeks; 4 engineers give about 96 over 24 weeks)

| Phase | Epic | Effort |
| --- | --- | --- |
| 0 | Repo, toolchain, CI skeleton, Vercel | 3 |
| 0 | Tokens, themes, contrast check | 2 |
| 0 | Core runtime v1 (base class, form mixin, slot, overlay, localise, define) | 3 |
| 0 | Manifest and codegen pipeline, three adapter skeletons | 3 |
| 0 | Pilot components (button, input, checkbox) to Definition of Done | 2 |
| 0 | Spikes S1–S8 | 3 |
| 1 | 28 remaining P0 items: 27 components plus keyboard controllers (4 waves) | 26 |
| 1 | Pilot app integration support, a11y hardening | 4 |
| 2 | Data grid (core, virtualiser integration, keyboard, 6 features) | 12 |
| 2 | Calendar, date picker, date range picker | 5 |
| 2 | Combobox, multi-select, number input, file upload | 6 |
| 2 | Other P1 components (17) | 11 |
| 2 | Figma parity support, ACR draft, docs patterns | 3 |
| Release | Audit fixes, performance pass, docs completion, RC | 10 |
|  | **Total** | **93** |

**P0 waves** (each wave starts when its core modules are stable)

1. **Primitives** (weeks 5–6): icon, icon button, link, badge, tag, divider, stack, card, spinner, progress, visually hidden, theme scope.
2. **Forms** (weeks 7–9): field, textarea, radio group, switch, select. Needs `FormAssociated`, `RovingTabindexController`, `TypeaheadController`.
3. **Overlays** (weeks 8–10): popover, tooltip, menu, dialog, toast, alert. Needs `OverlayController`, `PresenceController`, `announce()`.
4. **Navigation and data** (weeks 10–12): tabs, accordion, pagination, table.

**Critical path:** tokens → `OverlayController` and `FormAssociated` → select → `VirtualizerController` → combobox and data grid → external audit → GA. The virtualiser is built in Phase 1 (weeks 9–10), ahead of need, to protect the grid stream.

## 29. Technical risks, PRD deltas and open decisions

This design changes or sharpens seven PRD points; they need product sign-off at the TDD review. The technical risks below are in addition to the PRD's risk table.

**PRD deltas**

| # | PRD said | This design | Why |
| --- | --- | --- | --- |
| D1 | Adapters add ≤ 0.3 KB per component | ≤ 0.3 KB per component plus a one-time shared adapter runtime (`@lit/react` or Angular base) of ≤ 1.5 KB | Shared runtime is unavoidable; per-component cost stays in budget |
| D2 | React adapter maps events to framework idioms | `onChange` keeps DOM semantics (on commit); `onInput` fires per keystroke | Matches the element's real events; avoids a hidden re-mapping layer |
| D3 | Combobox options (implied light-DOM children) | Combobox takes an `options` data property; only `ui-select` accepts `ui-option` children | Keeps `aria-activedescendant` inside one shadow root (section 20) |
| D4 | Components may compose each other | Templates never render other custom elements | Makes prefixes and scoped registries safe (section 13) |
| D5 | Theme CSS implied optional | Theme CSS is required; no literal fallbacks in components | Saves size; dev warning when missing |
| D6 | Production docs deploy from `main` after each release | The release workflow deploys with the Vercel CLI; Git auto-deploys of main are off | Docs never describe unreleased APIs |
| D7 | Vue: types + `v-model` bindings | Generated wrapper components for form controls; native use for the rest | Uniform `v-model` for value and checked controls |

**Technical risks**

| Risk | Likelihood | Mitigation |
| --- | --- | --- |
| Browser CI time grows past 15 minutes as stories multiply | High | Sharding, affected-only runs, full matrix moved to nightly |
| Screenshot flakiness across engines | Medium | Single Docker image, fixed fonts, per-engine baselines, spike S8; Chromatic as fallback |
| Lit SSR (Labs) API changes | Medium | SSR is optional; SSR code isolated in tests and docs; pin and track releases |
| Scoped registries behave differently with Lit template cloning | Medium | No nested custom elements in our templates; spike S3; custom-prefix fallback |
| Element reflection gaps break combobox semantics in one engine | Medium | Data-driven options in one shadow root; spike S7 |
| `pnpm` + Changesets + OIDC publishing friction | Medium | `pnpm pack` then `npm publish`; spike S5 dry run before the first beta |
| Angular proxy pattern breaks with a future Angular compiler change | Low | Same pattern as Stencil's Angular output; CI on current and previous majors; watch angular/angular#69957 |
| Data grid misses 20 KB with all P1 features | Medium | Features lazy by design; core budget only covers sort and selection |

**Open technical decisions** (owner: engineering lead; default applies if no decision by end of Phase 0)

- [x] Authoring library: Lit (default) or Stencil, from spike S1. Decided: Lit ([ADR-009](../docs/adr/0009-lit-as-the-authoring-library.md)); Stencil was slower and larger per component, and would replace the build and codegen pipeline.
- [x] React wrapper generator: `@lit/react` + in-house generator (default) or `@wc-toolkit/react-wrappers`. Decided: default (P0-35, [adapters.md](../docs/contributing/adapters.md)).
- [x] Data grid engine: in-house (default) or `@tanstack/table-core`, from spike S6. Decided: in-house ([ADR-008](../docs/adr/0008-in-house-data-grid-model-engine.md)).
- [x] Virtualiser: in-house controller (default) or `@lit-labs/virtualizer`. Decided: in-house `VirtualizerController` ([ADR-011](../docs/adr/0011-in-house-virtualizer-controller.md)); the labs package is a second dependency at about 7.5 KB brotli.
- [x] Visual testing: self-hosted Vitest screenshots (default) or Chromatic. Decided: self-hosted, baselines only in the Playwright image, Chromium with `--disable-partial-raster` ([ADR-010](../docs/adr/0010-self-hosted-vitest-visual-tests.md), spike S8).
- [x] Decorators: TypeScript experimental decorators (default) or standard decorators with `accessor`. Decided: neither in components; `static properties` ([ADR-012](../docs/adr/0012-static-properties-instead-of-decorators.md)), because decorators cost bytes against the size budgets. Tests may use them.
- [x] Shared runtime budget (raised in P0-45, runtime at 6,998 of 7,000 B). Decided: 7 KB for the base runtime, 1.5 KB per further core controller (overlay 2 KB), 12 KB for the whole shared runtime ([ADR-013](../docs/adr/0013-runtime-budget-base-runtime-and-shared-controllers.md)); PRD budgets updated.
- [x] Minimum Angular version: 17 (default, decorator inputs) or raise to use signal inputs. Default kept (P0-36): peer `>=17`, no signal inputs; built with Angular 21 because Angular 22 needs TypeScript 6.

## 30. Appendix: references

Pages consulted for current tool behaviour, checked 26 November 2026.

- [Lit](https://lit.dev/): runtime size and project overview
- [Vitest: configuring Playwright](https://vitest.dev/guide/browser/playwright): `@vitest/browser-playwright` provider
- [Vitest 4.0 announcement](https://main.vitest.dev/blog/vitest-4): Browser Mode stable, separate provider packages, `toMatchScreenshot`
- [npm trusted publishers](https://docs.npmjs.com/trusted-publishers): npm 11.5.1+, Node 22.14+, `id-token: write`
- [npm trusted publishing GA (GitHub changelog)](https://github.blog/changelog/2025-07-31-npm-trusted-publishing-with-oidc-is-generally-available/)
- [Trusted publishing pitfalls with scoped packages](https://dev.to/acartag7/npm-trusted-publishing-with-github-actions-oidc-what-the-docs-dont-tell-you-scoped-packages-2955): `registry-url` and `NODE_AUTH_TOKEN`
- [Custom Elements Manifest analyzer plugins](https://custom-elements-manifest.open-wc.org/analyzer/plugins/intro)
- [WC Toolkit JSX types](https://www.pkgstats.com/pkg:@wc-toolkit/jsx-types) and [React wrappers](https://github.com/wc-toolkit/react-wrappers)
- [VS Code custom data generator](https://npmjs.com/package/custom-element-vs-code-integration) and [JetBrains web-types generator](https://www.npmjs.com/package/custom-element-jet-brains-integration)
- [Scoped custom element registries (Chrome for Developers)](https://developer.chrome.com/blog/scoped-registries)
- [ShadowRoot.customElementRegistry (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/ShadowRoot/customElementRegistry)
- [Storybook 10](https://storybook.js.org/blog/storybook-10/) and [Storybook for Web Components with Vite](https://storybook.js.org/docs/get-started/frameworks/web-components-vite)
- [Deploying Storybook with Vercel](https://vercel.com/kb/guide/storybook-with-vercel)
- [CSS anchor positioning becomes Baseline (web.dev, January 2026)](https://web.dev/blog/web-platform-01-2026)
- [Angular PR #69957: Custom Elements Manifest support](https://github.com/angular/angular/pull/69957)
