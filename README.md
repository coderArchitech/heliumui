# heliumui

[![CI](https://github.com/coderArchitech/heliumui/actions/workflows/ci.yml/badge.svg)](https://github.com/coderArchitech/heliumui/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A small, fast, framework-agnostic component library for B2B web apps. Components are standard Web Components (custom elements built with [Lit](https://lit.dev)), so one codebase works in React, Angular, Vue, Svelte and plain HTML, with thin generated adapters for framework-native forms and events.

> **Status: pre-release.** Every package is at version `0.0.0` and **nothing is published to npm yet**. The library has 75 custom elements: 3 are `@status beta` (`ui-button`, `ui-checkbox`, `ui-input`), 72 are `@status experimental` and none is `stable` yet, so APIs may still change before 1.0. Waves 1–13 are done (128 of 132 tasks). Before the 1.0 release candidate (R-12) these remain: the external accessibility audit (R-09), product sign-off on the PRD deltas (P0-02) and the pilot app integration (P1-32); see [wiki/Task.md](wiki/Task.md). The install commands below are the ones that will work once the packages are published; until then, use the packages [from this workspace](#using-the-packages-before-they-are-published).

## Why heliumui

- **Small.** The shared runtime (Lit plus every `@heliumui/core` module the components use) is 12.61 kB min + brotli, and its base (Lit, element, forms, registration, slots, glyphs, styles) is 6.97 kB. On top of that most components add 0.2–3.6 kB; the largest are the combobox (4.79 kB) and the data grid (12.96 kB, with its optional features loaded on demand). Size budgets are enforced in CI for every component, core module and adapter wrapper.
- **Fast.** Components render without layout reads, ship static constructable stylesheets, and are benchmarked against the base branch on every pull request.
- **Framework-agnostic.** Custom elements work everywhere. React and Angular get a generated wrapper for every element, and Vue gets `v-model` wrappers for the form controls; each wrapper adds under 0.3 kB.
- **Native forms.** The 14 form controls are form-associated custom elements: they take part in `<form>`, `FormData`, `form.reset()`, constraint validation and `<fieldset disabled>`.
- **Accessible by design.** Semantics live inside each component's shadow root, keyboard maps follow the WAI-ARIA APG patterns, and every story is checked with axe in light, dark and high contrast and for target size; see [Accessibility](#accessibility-and-internationalisation).
- **Themeable with tokens.** Every colour, size and motion value is a CSS custom property, with light, dark and high-contrast themes, three densities and runtime brand themes.
- **One runtime dependency.** `lit` is the only runtime dependency of the components.

### Compared with other Web Component libraries

From the published comparison ([Storybook "Benchmarks/Comparison"](apps/docs/docs/benchmarks/comparison.mdx), [method](docs/contributing/benchmarks.md#competitor-comparison)), measured on 2026-12-15 in Chromium 158 (headless, 4 vCPUs, no GPU); the data grid row was re-measured on 2026-12-17 with ten grids. Bundle: the component modules and everything they import, Lit included, theme CSS excluded, minified + brotli. Render: median of 21 samples of creating, rendering and laying out the instances (1,000 for button, input and checkbox; 100 for the composite components; one page). Lower is better.

| Component | heliumui 0.0.0 | Web Awesome 3.15.0 | Shoelace 2.20.1 | Material Web 2.5.0 |
| --- | --- | --- | --- | --- |
| Button (×1,000) | **7.4 KB**, **76.3 ms** | 33.6 KB, 150.8 ms | 15.7 KB, 141.1 ms | 12.6 KB, 300.9 ms |
| Input (×1,000) | **8.3 KB**, **112.1 ms** | 33.5 KB, 207.9 ms | 15.6 KB, 209.6 ms | 16.6 KB, 563.9 ms |
| Checkbox (×1,000) | **8.0 KB**, **100.1 ms** | 28.5 KB, 273.2 ms | 13.2 KB, 140.4 ms | 12.1 KB, 260.4 ms |
| Select (×100) | **11.5 KB**, **66.8 ms** | 49.8 KB, 148.0 ms | 27.5 KB, 129.4 ms | 26.6 KB, 285.3 ms |
| Dialog (×100) | **13.0 KB**, **44.4 ms** | 39.6 KB, 109.5 ms | 22.2 KB, 82.0 ms | 24.4 KB, 111.8 ms |
| Tabs (×100) | **8.7 KB**, **59.5 ms** | 36.6 KB, 86.2 ms | 15.7 KB, 82.4 ms | 12.5 KB, 119.1 ms |
| Menu (×100) | **11.9 KB**, **56.8 ms** | 48.0 KB, 110.3 ms | 29.5 KB, 439.5 ms | 20.6 KB, 153.0 ms |
| Tooltip (×100) | **9.9 KB**, **35.2 ms** | 44.5 KB, 64.1 ms | 25.3 KB, 50.9 ms | no tooltip |
| B2B settings page (×1) | **18.1 KB**, **25.5 ms** | 58.4 KB, 47.9 ms | 39.5 KB, 39.3 ms | 40.2 KB, 61.0 ms |

heliumui is the smallest and fastest in every comparable row. The combobox (13.8 KB, 83.3 ms ×100), date picker (13.9 KB, 148.9 ms ×100) and data grid (22.9 KB, 79.4 ms for ten grids of 1,000 rows) have no equivalent in the pinned libraries, so they have no head-to-head. Overlays are measured closed; opening them is not compared. Render times depend on the machine; compare the libraries within the table, not the absolute numbers.

Every pull request runs the same suite and gates heliumui against its base branch: the PR and base builds are measured back to back in each run, taking turns going first, which gives one PR/base time ratio per run (51 runs in CI). Render is a regression when the median ratio is over +5% and its whole 95% confidence interval is above 0%; brotli more than 1% larger is a regression too. A regression fails the job unless the PR has the `perf-regression-accepted` label. Competitor numbers are reported, not gated. Details: [docs/contributing/benchmarks.md](docs/contributing/benchmarks.md#competitor-comparison).

## Components

75 elements in 61 entry points (`@heliumui/ui/<name>`; child elements such as `ui-option` come with their parent's entry). Every element has a React wrapper named after the tag (`ui-date-picker` → `DatePicker`) and an Angular standalone proxy (`UiDatePickerComponent`); the last column lists the extra form bindings of the 14 form controls: the Angular `ControlValueAccessor` and the Vue `v-model` wrapper. Grouped as on the docs site (Storybook, `pnpm dev`; one page per component in [apps/docs/docs](apps/docs/docs)).

Incremental size is from `pnpm size`: the entry point's own code, minified + brotli, without Lit and `@heliumui/core` (they are the shared runtime). A row with several elements is one entry; its budget is the largest `@size` tier among them. Priority is the PRD's: P0 is the core set, P1 the second set including the data grid.

### Actions

| Element | Status | Priority | Size tier (budget) | Incremental size | Angular forms / Vue `v-model` |
| --- | --- | --- | --- | --- | --- |
| `<ui-button>` | beta | P0 | simple (1.5 kB) | 1.49 kB | — |
| `<ui-button-group>` | experimental | P1 | simple (1.5 kB) | 984 B | — |
| `<ui-icon-button>` | experimental | P0 | simple (1.5 kB) | 1.19 kB | — |
| `<ui-split-button>` | experimental | P1 | simple (1.5 kB) | 1.48 kB | — |

### Data display

| Element | Status | Priority | Size tier (budget) | Incremental size | Angular forms / Vue `v-model` |
| --- | --- | --- | --- | --- | --- |
| `<ui-avatar>` | experimental | P1 | simple (1.5 kB) | 909 B | — |
| `<ui-avatar-group>` | experimental | P1 | simple (1.5 kB) | 842 B | — |
| `<ui-badge>` | experimental | P0 | simple (1.5 kB) | 816 B | — |
| `<ui-data-grid>` | experimental | P1 | grid (20 kB) | 12.96 kB | — |
| `<ui-description-list>` | experimental | P1 | simple (1.5 kB) | 593 B | — |
| `<ui-format-date>` | experimental | P1 | simple (1.5 kB) | 636 B | — |
| `<ui-format-number>` | experimental | P1 | simple (1.5 kB) | 511 B | — |
| `<ui-list>` | experimental | P1 | medium (4 kB) | 2.7 kB | — |
| `<ui-relative-time>` | experimental | P1 | simple (1.5 kB) | 807 B | — |
| `<ui-stat>` | experimental | P1 | simple (1.5 kB) | 991 B | — |
| `<ui-table>` | experimental | P0 | medium (4 kB) | 2.29 kB | — |
| `<ui-tag>` | experimental | P0 | simple (1.5 kB) | 1.2 kB | — |
| `<ui-tree>`, `<ui-tree-item>` | experimental | P1 | medium (4 kB) | 2.85 kB | — |
| `<ui-virtual-list>` | experimental | P1 | medium (4 kB) | 1.25 kB | — |

### Feedback

| Element | Status | Priority | Size tier (budget) | Incremental size | Angular forms / Vue `v-model` |
| --- | --- | --- | --- | --- | --- |
| `<ui-alert>` | experimental | P0 | simple (1.5 kB) | 1.35 kB | — |
| `<ui-empty-state>` | experimental | P1 | simple (1.5 kB) | 715 B | — |
| `<ui-progress>` | experimental | P0 | simple (1.5 kB) | 968 B | — |
| `<ui-skeleton>` | experimental | P1 | simple (1.5 kB) | 640 B | — |
| `<ui-spinner>` | experimental | P0 | simple (1.5 kB) | 468 B | — |
| `<ui-toast>`, `<ui-toast-region>` | experimental | P0 | medium (4 kB) | 2.38 kB | — |

### Forms

| Element | Status | Priority | Size tier (budget) | Incremental size | Angular forms / Vue `v-model` |
| --- | --- | --- | --- | --- | --- |
| `<ui-calendar>` | experimental | P1 | medium (4 kB) | 3.03 kB | — |
| `<ui-checkbox>` | beta | P0 | medium (4 kB) | 1.69 kB | `UiBooleanValueAccessor` / `UiCheckbox` |
| `<ui-checkbox-group>` | experimental | P0 | medium (4 kB) | 1.79 kB | `UiMultiValueAccessor` / `UiCheckboxGroup` |
| `<ui-combobox>` | experimental | P1 | complex (8 kB) | 4.79 kB | `UiTextValueAccessor` / `UiCombobox` |
| `<ui-date-picker>` | experimental | P1 | complex (8 kB) | 3.34 kB | `UiSelectValueAccessor` / `UiDatePicker` |
| `<ui-date-range-picker>` | experimental | P1 | complex (8 kB) | 2.01 kB | `UiSelectValueAccessor` / `UiDateRangePicker` |
| `<ui-field>` | experimental | P0 | medium (4 kB) | 1.39 kB | — |
| `<ui-file-upload>` | experimental | P1 | medium (4 kB) | 3.46 kB | `UiFileValueAccessor` / `UiFileUpload` |
| `<ui-input>` | beta | P0 | medium (4 kB) | 1.95 kB | `UiTextValueAccessor` / `UiInput` |
| `<ui-multi-select>` | experimental | P1 | complex (8 kB) | 2.02 kB | `UiMultiValueAccessor` / `UiMultiSelect` |
| `<ui-number-input>` | experimental | P1 | medium (4 kB) | 3.07 kB | `UiNumberValueAccessor` / `UiNumberInput` |
| `<ui-radio-group>`, `<ui-radio>` | experimental | P0 | medium (4 kB) | 2.43 kB | `UiSelectValueAccessor` / `UiRadioGroup` |
| `<ui-segmented-control>`, `<ui-segment>` | experimental | P1 | medium (4 kB) | 1.14 kB | `UiSelectValueAccessor` / `UiSegmentedControl` |
| `<ui-select>`, `<ui-option>`, `<ui-option-group>` | experimental | P0 | medium (4 kB) | 3.56 kB | `UiSelectValueAccessor` / `UiSelect` |
| `<ui-switch>` | experimental | P0 | medium (4 kB) | 1.81 kB | `UiBooleanValueAccessor` / `UiSwitch` |
| `<ui-textarea>` | experimental | P0 | medium (4 kB) | 1.86 kB | `UiTextValueAccessor` / `UiTextarea` |

### Layout

| Element | Status | Priority | Size tier (budget) | Incremental size | Angular forms / Vue `v-model` |
| --- | --- | --- | --- | --- | --- |
| `<ui-app-shell>` | experimental | P1 | medium (4 kB) | 1.87 kB | — |
| `<ui-card>` | experimental | P0 | simple (1.5 kB) | 864 B | — |
| `<ui-divider>` | experimental | P0 | simple (1.5 kB) | 680 B | — |
| `<ui-grid>` | experimental | P1 | simple (1.5 kB) | 597 B | — |
| `<ui-stack>` | experimental | P0 | simple (1.5 kB) | 457 B | — |

### Media

| Element | Status | Priority | Size tier (budget) | Incremental size | Angular forms / Vue `v-model` |
| --- | --- | --- | --- | --- | --- |
| `<ui-icon>` | experimental | P0 | simple (1.5 kB) | 1.47 kB | — |

### Navigation

| Element | Status | Priority | Size tier (budget) | Incremental size | Angular forms / Vue `v-model` |
| --- | --- | --- | --- | --- | --- |
| `<ui-accordion>` | experimental | P0 | simple (1.5 kB) | 814 B | — |
| `<ui-breadcrumbs>`, `<ui-breadcrumb-item>` | experimental | P1 | simple (1.5 kB) | 1.44 kB | — |
| `<ui-details>` | experimental | P0 | simple (1.5 kB) | 1.15 kB | — |
| `<ui-link>` | experimental | P0 | simple (1.5 kB) | 875 B | — |
| `<ui-pagination>` | experimental | P0 | medium (4 kB) | 1.7 kB | — |
| `<ui-side-nav>`, `<ui-side-nav-group>`, `<ui-side-nav-item>` | experimental | P1 | medium (4 kB) | 1.84 kB | — |
| `<ui-stepper>`, `<ui-step>` | experimental | P1 | medium (4 kB) | 2.12 kB | — |
| `<ui-tabs>`, `<ui-tab>`, `<ui-tab-panel>` | experimental | P0 | medium (4 kB) | 2.82 kB | — |

### Overlays

| Element | Status | Priority | Size tier (budget) | Incremental size | Angular forms / Vue `v-model` |
| --- | --- | --- | --- | --- | --- |
| `<ui-dialog>` | experimental | P0 | medium (4 kB) | 2.22 kB | — |
| `<ui-drawer>` | experimental | P1 | medium (4 kB) | 1.08 kB | — |
| `<ui-menu>`, `<ui-menu-group>`, `<ui-menu-item>` | experimental | P0 | medium (4 kB) | 3.54 kB | — |
| `<ui-popover>` | experimental | P0 | medium (4 kB) | 1.6 kB | — |
| `<ui-tooltip>` | experimental | P0 | medium (4 kB) | 1.62 kB | — |

### Utilities

| Element | Status | Priority | Size tier (budget) | Incremental size | Angular forms / Vue `v-model` |
| --- | --- | --- | --- | --- | --- |
| `<ui-theme>` | experimental | P0 | simple (1.5 kB) | 282 B | — |
| `<ui-visually-hidden>` | experimental | P0 | simple (1.5 kB) | 232 B | — |

The data grid's optional features are separate modules loaded on first use: filtering 1.33 kB, column menu 813 B, CSV export 606 B, column reorder 416 B, editing 239 B, column resize 208 B.

All 40 P0 elements together, with the shared runtime: 33.41 kB min + brotli (budget 45 kB). The tokens' light theme CSS is 1.7 kB. Status values follow TDD §27: `experimental` → `beta` → `stable`; CSS parts, custom properties, custom states, events, slots and keyboard maps of each element are in [`custom-elements.json`](packages/components/custom-elements.json) and on its docs page.

## Browser and framework support

From the PRD ("SSR, browser support and compatibility"):

- The last two major versions of **Chrome, Edge, Firefox and Safari** (macOS and iOS), plus the current **Firefox ESR**.
- Not supported: Internet Explorer, pre-Chromium Edge, any browser without native custom elements and Shadow DOM.
- Web features are used once they are Baseline "widely available"; newer ones (CSS anchor positioning, scoped registries) are progressive enhancements with a fallback.
- Output is ESM only, ES2022, no polyfills ([ADR-007](docs/adr/0007-esm-only-es2022-output.md)).

Unit tests run in Chromium, Firefox and WebKit in CI.

| Framework | Package | Peer versions | Tested in the playgrounds |
| --- | --- | --- | --- |
| React | `@heliumui/react` | `react` 18 or 19 | React 19, React 18, Next.js 16 (App Router) |
| Angular | `@heliumui/angular` | `@angular/core` and `@angular/forms` 17 or later | Angular 21, zoneless and with Zone.js |
| Vue | `@heliumui/vue` | `vue` 3.4 or later | Vue 3.5 (Vite), Nuxt 4 (SSR) |
| Svelte 5 | types only, `@heliumui/ui/svelte` | — | Not tested yet |
| Plain HTML | CDN autoloader | — | No build, strict CSP with Trusted Types |

**SSR:** every module is safe to import on the server (no `window` or `document` at import time). Every element renders with [`@lit-labs/ssr`](https://lit.dev/docs/ssr/overview/) into Declarative Shadow DOM and hydrates on the client; the tests snapshot each element's server HTML and fail on a hydration mismatch. Each element's `@ssr` level is on its docs page: 56 render fully, 17 overlays and pickers render their trigger or frame (`shell`, panels render when they open), and `ui-data-grid` and `ui-virtual-list` render on the client. Server rendering is optional: the Next.js and Nuxt playgrounds send the tags in the server HTML and the elements upgrade after hydration, and `@heliumui/ui/styles/global.css` reserves their space so there is no layout shift. See the docs site's "Foundations/Server rendering" page ([ssr.mdx](apps/docs/docs/foundations/ssr.mdx)).

## Installation

Once published:

```sh
npm install @heliumui/ui @heliumui/tokens
# plus the adapter for your framework, if any
npm install @heliumui/react      # or @heliumui/angular, @heliumui/vue
```

`@heliumui/ui` brings `lit` and `@heliumui/core` with it. `@heliumui/tokens` holds the theme CSS. It is a separate install, but load one of its CSS files: the components take their colours, spacing and sizes from its custom properties and have no built-in theme.

### Using the packages before they are published

Inside this repository, apps depend on the packages with `workspace:*`, as the [playgrounds](apps) do. To try them in a project outside the repository, pack them and install the tarballs together (they depend on each other at `0.0.0`):

```sh
# in the heliumui checkout
pnpm install && pnpm build
pnpm pack:check --out ../heliumui-tarballs

# in your project
npm install ../heliumui-tarballs/heliumui-core-0.0.0.tgz \
  ../heliumui-tarballs/heliumui-ui-0.0.0.tgz \
  ../heliumui-tarballs/heliumui-tokens-0.0.0.tgz
# React: add heliumui-react-0.0.0.tgz; Vue: heliumui-vue-0.0.0.tgz; Angular: heliumui-angular-0.0.0.tgz
```

## Quick start

### Plain HTML (CDN)

The `@heliumui/ui` tarball contains a `cdn/` folder (Lit and core bundled, minified) that jsDelivr and unpkg serve straight from npm. The autoloader defines each `ui-*` tag the first time it appears in the page.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@heliumui/tokens@VERSION/dist/all.css" />
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@heliumui/ui@VERSION/dist/styles/global.css" />
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@heliumui/ui@VERSION/cdn/autoloader.js"
  integrity="sha384-…"
  crossorigin="anonymous"
></script>

<form>
  <ui-input label="Email" type="email" name="email" required></ui-input>
  <ui-checkbox label="Accept terms" name="terms" required></ui-checkbox>
  <ui-button type="submit" variant="primary">Submit</ui-button>
</form>
```

- Replace `VERSION` with an exact version once one is published. A pinned version keeps the files, and so the hashes, stable.
- **Subresource Integrity:** `cdn/sri.json` in the package lists the `sha384-…` hash of every script (`autoloader.js`, `components/<name>.js` and the shared `chunks/*.js`). Put the autoloader's hash in `integrity`. The autoloader imports the other files dynamically, which `integrity` on the `<script>` tag does not cover; to pin those too, list their hashes in an import map's `integrity` field, or self-host the `cdn/` folder.
- To skip the autoloader, load one component directly: `<script type="module" src="…/@heliumui/ui@VERSION/cdn/components/button.js">`.
- The setup works under a strict Content-Security-Policy with Trusted Types; see [apps/playground-html](apps/playground-html).

### Bundlers (any framework or none)

```ts
import '@heliumui/tokens/all.css';
import '@heliumui/ui/styles/global.css';
import '@heliumui/ui/input'; // defines <ui-input>
import '@heliumui/ui/button'; // defines <ui-button>
```

Each `@heliumui/ui/<name>` entry defines its element and exports its class; `@heliumui/ui/<name>/class` exports the class without defining it (custom prefixes, scoped registries; see [ADR-004](docs/adr/0004-registration-entry-points-and-custom-prefixes.md)).

### React

```tsx
import '@heliumui/tokens/all.css';
import '@heliumui/ui/styles/global.css';
import { useState } from 'react';
import { Button, Checkbox, Input } from '@heliumui/react';

export function SignUp() {
  const [email, setEmail] = useState('');
  const [terms, setTerms] = useState(false);
  return (
    <form onSubmit={(e) => { e.preventDefault(); console.log(new FormData(e.currentTarget)); }}>
      <Input label="Email" type="email" name="email" required
        value={email} onInput={(e) => setEmail(e.currentTarget.value)} />
      <Checkbox label="Accept terms" name="terms" required
        checked={terms} onChange={(e) => setTerms(e.currentTarget.checked)} />
      <Button type="submit" variant="primary">Submit</Button>
    </form>
  );
}
```

Wrappers are `'use client'` modules, so they work in Next.js App Router pages. `onChange` keeps the DOM meaning (fires when the value is committed). React 19 apps can also use the raw tags, typed through `@heliumui/ui/jsx`. More: [packages/react](packages/react).

### Angular

```ts
import { Component } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { UiModule } from '@heliumui/angular';

@Component({
  selector: 'app-sign-up',
  imports: [UiModule, ReactiveFormsModule, FormsModule],
  template: `
    <form ngNativeValidate (submit)="submit($event)">
      <ui-input label="Email" type="email" name="email" required [formControl]="email"></ui-input>
      <ui-checkbox label="Accept terms" name="terms" required [(ngModel)]="terms"></ui-checkbox>
      <ui-button type="submit" variant="primary">Submit</ui-button>
    </form>
  `,
})
export class SignUpComponent {
  readonly email = new FormControl('');
  terms = false;
  submit(event: Event) {
    event.preventDefault();
  }
}
```

Add the CSS to `angular.json` `styles`: `node_modules/@heliumui/tokens/dist/all.css` and `node_modules/@heliumui/ui/dist/styles/global.css`. No `CUSTOM_ELEMENTS_SCHEMA` is needed. `ngNativeValidate` keeps the components' native validation (Angular adds `novalidate` to forms otherwise). More: [packages/angular](packages/angular).

### Vue

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { UiCheckbox, UiInput } from '@heliumui/vue';
import '@heliumui/ui/button'; // elements without a wrapper are used as plain tags

const email = ref('');
const terms = ref(false);
</script>

<template>
  <form @submit.prevent>
    <UiInput v-model="email" label="Email" type="email" name="email" required />
    <UiCheckbox v-model="terms" label="Accept terms" name="terms" required />
    <ui-button type="submit" variant="primary">Submit</ui-button>
  </form>
</template>
```

```ts
// vite.config.ts (Nuxt: vue: { compilerOptions: { isCustomElement } } in nuxt.config.ts)
import vue from '@vitejs/plugin-vue';
import { isCustomElement } from '@heliumui/vue';
export default { plugins: [vue({ template: { compilerOptions: { isCustomElement } } })] };
```

Import `@heliumui/tokens/all.css` and `@heliumui/ui/styles/global.css` in `main.ts`. More: [packages/vue](packages/vue).

## Theming, tokens, dark mode and density

```html
<html data-ui-theme="dark" data-ui-density="compact">
  <section data-ui-theme="high-contrast">…</section>
</html>
```

| Attribute | Values | Default |
| --- | --- | --- |
| `data-ui-theme` | `light`, `dark`, `high-contrast` | `light`; with `all.css`, `dark` when the OS prefers dark and no theme is set |
| `data-ui-density` | `compact`, `comfortable`, `spacious` | `comfortable` |
| `data-ui-brand` | a runtime brand id | none |

- Tokens are CSS custom properties named `--ui-<category>-<role>-<variant>-<state>`, in `@layer ui.tokens`, so unlayered app CSS overrides them. Any element can re-scope its subtree.
- Load `@heliumui/tokens/all.css` to switch themes, or one theme file (`light.css`, `dark.css`, `high-contrast.css`).
- Per component: `--ui-<component>-*` custom properties (for example `--ui-button-radius`) and `::part()` (for example `ui-input::part(field)`); both are listed in each component's docs.
- `<ui-theme>` sets `data-ui-theme`, `data-ui-density` and `data-ui-brand` on one wrapper element (properties `theme`, `density`, `brand`), for a themed region without touching `<html>`.
- Runtime brand themes from one colour: `createBrandTheme()` and `adoptTheme()` from `@heliumui/tokens/brand`. It throws when no text colour reaches 4.5:1 on the brand's primary action (7:1 in high contrast).
- Every themed colour pair is checked at build time: 4.5:1 for text and 3:1 for UI in light and dark, 7:1 and 4.5:1 in high contrast.
- Also shipped: a Tailwind v4 theme (`@heliumui/tokens/tailwind.css`), Figma variables (theme and density modes) and TypeScript constants. Under `prefers-reduced-motion: reduce` every motion duration is 0.

Details: [packages/tokens](packages/tokens/README.md).

## Accessibility and internationalisation

- Target: WCAG 2.2 AA. Every story is a test (494 stories at the pre-audit) and runs axe once per theme in CI, in light, dark and high contrast; violations fail the job.
- **Target size (WCAG 2.5.8):** after every story and its `play` function, the page switches to compact density and every visible, enabled target must be at least 24 × 24 CSS px or meet the spacing exception. There is no allow-list.
- **Forced colours:** components map their states to system colours under `forced-colors: active`. A browser test emulates forced colours and requires a visible outline at every tab stop of every element (86 stops when written), and the visual suite has 13 forced-colours panels (button, form controls, tabs, open dialog, menu and tooltip, a data grid with a selected row, a focus ring), with baselines generated in the Playwright image.
- **Reflow:** at a 320 × 640 viewport no docs example scrolls the page sideways, left to right or right to left (988 of 988 story runs in the wave 13 sweep). Tooltips and submenus near the inline edge can still be cut by the viewport (pre-audit PA-16, open).
- **Internal pre-audit:** [docs/accessibility/pre-audit-2026-12.md](docs/accessibility/pre-audit-2026-12.md) lists the checks above plus text spacing, focus not obscured, reduced motion and dragging, every finding with its status, and the open questions for the external auditor. A draft accessibility conformance report is in [docs/accessibility/acr-draft.md](docs/accessibility/acr-draft.md); it claims no conformance level until the audit.
- Form controls take a `label` attribute or a `label` slot and log a warning in development builds when they have neither. ARIA never crosses a shadow boundary by ID.
- Keyboard maps follow the APG patterns and are exported as data: 37 maps (`buttonKeyboard`, `selectKeyboard`, `dataGridKeyboard`, `treeKeyboard`, …), each tested key by key and listed on its component's docs page.
- Validation errors appear only after interaction or a submit attempt (`:state(user-invalid)`) and are announced through a polite live region.
- Styles use CSS logical properties only, so `dir="rtl"` works without extra CSS; direction-implying glyphs and arrow keys mirror.
- Built-in strings come from a translation registry (`registerTranslation()` from `@heliumui/core/localize`), selected by the nearest `lang` attribute. 21 elements use it: alert, calendar, checkbox group, combobox, data grid, date picker, date range picker, dialog, drawer, file upload, link, multi-select, number input, pagination, radio group, segmented control, spinner, table, tag, textarea and toast. `@heliumui/ui/translations/<code>.js` ships packs for `ar`, `de`, `es`, `fr`, `he`, `it`, `ja`, `nl`, `pt` and `zh` (machine-drafted, awaiting native-speaker review). Dates and numbers are formatted with the browser's `Intl` APIs, so no locale data ships.
- Still to do before 1.0: the external audit with the screen-reader matrix (R-09), manual NVDA and VoiceOver passes and accessibility sign-off for each component (Definition of Done).

## Packages

| Package | Description |
| --- | --- |
| [`@heliumui/ui`](packages/components) | The 75 `ui-*` web components, translation packs, CDN build, Custom Elements Manifest, JSX/Svelte types and IDE data |
| [`@heliumui/core`](packages/core) | Shared runtime: `UiElement` base class, form association, overlay, modal stack, presence, localisation, date helpers, slot, resize, roving-tabindex, typeahead and virtualizer controllers, live-region announcements, safe registration |
| [`@heliumui/tokens`](packages/tokens) | Design tokens: theme CSS (light, dark, high contrast), densities, TypeScript constants, Figma variables, Tailwind v4 theme, runtime brand themes |
| [`@heliumui/icons`](packages/icons) | 48 SVG icons as tree-shakable ES modules, plain SVG files and `icons.json` metadata |
| [`@heliumui/react`](packages/react) | React 18/19 wrappers for all 75 elements, generated with `@lit/react` |
| [`@heliumui/angular`](packages/angular) | Angular standalone proxies for all 75 elements and `ControlValueAccessor`s for the 14 form controls |
| [`@heliumui/vue`](packages/vue) | Vue 3 `v-model` wrappers for the 14 form controls and template types for every tag |

All published packages share one version number. Private workspace packages: [`codegen`](packages/codegen) (manifest and generators), the [apps](#repository-structure) and the [tools](tools).

## Repository structure

```text
packages/
  components/   @heliumui/ui: src/<name>/ per component (class, styles, define.ts, tests, stories)
  core/         @heliumui/core
  tokens/       @heliumui/tokens (DTCG JSON → Style Dictionary)
  icons/        @heliumui/icons
  react/ angular/ vue/   generated framework adapters
  codegen/      Custom Elements Manifest analyzer, JSDoc check, generators (private)
apps/
  docs/         Storybook 10 docs site
  benchmarks/   Tachometer render benchmarks and the competitor comparison
  playground-react/ playground-angular/ playground-vue/ playground-html/   e2e playgrounds
  examples/     example pages: catalogue, dashboards, team management, checkout
tools/
  api-diff/     public API diff and semver check
  check-deps/   workspace dependency rules
  test/         shared Vitest browser helpers (test-utils)
e2e/            cross-framework Playwright specs
scripts/        size, pack check, new-component generator
docs/           adr/, rfcs/, accessibility/, contributing/, spikes/, figma/
wiki/           PRD, TDD and the task tracker
```

## Development

Requirements: **Node.js 24** (see `.nvmrc`) and **pnpm 10** through Corepack (the exact version is pinned in `packageManager`).

```sh
git clone https://github.com/coderArchitech/heliumui.git
cd heliumui
corepack enable pnpm
pnpm install
pnpm build
pnpm dev            # Storybook on http://localhost:6006
```

With fnm: `fnm install 24 && fnm use 24`. Corepack bundled with Node 20 (0.29) fails with `Cannot find matching keyid`; use Node 24. Browser tests need Playwright's browsers once: `pnpm exec playwright install chromium firefox webkit`.

### Scripts

| Command | What it does |
| --- | --- |
| `pnpm build` | Builds every package and app (Turborepo) |
| `pnpm codegen` | Regenerates the Custom Elements Manifest, exports map, types, IDE data, size budgets and adapters; commit the result |
| `pnpm codegen:check` | Fails if a committed generated file is stale |
| `pnpm lint` | ESLint, Stylelint, `publint`, type checks, dependency rules, Prettier |
| `pnpm format` | Prettier, writing changes |
| `pnpm test` | Every package's tests (Vitest node and browser projects, `node --test` suites) |
| `pnpm vitest --project=browser --browser=chromium <path>` | Fast loop for component and core tests in one engine |
| `pnpm vitest --project=node` | Node-only tests (codegen, SSR imports, data grid model) |
| `pnpm vitest --project=storybook` | Every story as a test: renders, `play` functions, axe |
| `pnpm e2e` | Cross-framework Playwright specs against the built playgrounds |
| `pnpm size` | Size budgets for the runtime, each component and each adapter wrapper |
| `pnpm --filter benchmarks bench` | Tachometer render benchmarks |
| `pnpm --filter benchmarks compare` | Size and render comparison with Web Awesome, Shoelace and Material Web |
| `pnpm new:component <name>` | Scaffolds a `ui-<name>` component |
| `pnpm changeset` | Records a change for the changelog |
| `pnpm dev` | Storybook docs site in dev mode |
| `pnpm api-diff` | Public API diff against the last published manifest |
| `pnpm pack:check` | Packs every public package and checks the tarballs |
| `pnpm release:readiness` | Read-only check of the release-candidate entry criteria |

More commands and their options: [docs/contributing/tooling.md](docs/contributing/tooling.md).

### Testing

Vitest 4 runs node tests (codegen, data grid model, SSR snapshots), browser tests in real Chromium, Firefox and WebKit, every Storybook story (axe in three themes, target size) and the visual suite; Playwright runs the same scenarios (forms, settings, dates, orders, overlays, SSR, CSP) against the React 18/19, Next.js, Angular (zoneless and Zone.js), Vue, Nuxt and plain-HTML playgrounds. See [docs/contributing/testing.md](docs/contributing/testing.md) and [e2e/README.md](e2e/README.md).

### Releases

[Changesets](https://github.com/changesets/changesets) with one fixed version for every `@heliumui/*` package. Merging the "version packages" PR on `main` publishes to npm under `latest` through npm trusted publishing (OIDC, provenance, no token); majors can go through a `next` prerelease channel, and release candidates publish under `rc`. `pnpm api-diff` checks that a changeset's bump matches the API change. The release workflow exists (`.github/workflows/release.yml`), and `pnpm release:readiness` checks the release-candidate entry criteria ([runbook](docs/contributing/release-candidate.md)); the npm organisation, trusted publishers and deploy environments still need a maintainer, so nothing is published yet. Details: [docs/contributing/releasing.md](docs/contributing/releasing.md).

## Documentation

- [PRD](wiki/PRD%20Lightweight%20Framework-Agnostic%20Component%20Library.md): requirements, Component API standard, Definition of Done
- [TDD](wiki/TDD%20Lightweight%20Framework-Agnostic%20Component%20Library.md): technical design (the PRD and TDD use `@acme/*` placeholders; TDD §1 maps them to `@heliumui/*`)
- [Task tracker](wiki/Task.md): what is done and what is next
- [Architecture decision records](docs/adr/README.md): ADR-001 to ADR-014
- [Component RFCs](docs/rfcs/README.md): one accepted RFC per component API
- [Accessibility](docs/accessibility): internal pre-audit, ACR draft and per-component evidence
- [Contributor docs](docs/contributing): packages, core, codegen, adapters, reference components, new components, testing, docs site, CI, benchmarks, releasing, release candidate, tooling
- [Phase 0 spike reports](docs/spikes): S1–S8
- Storybook docs site: `pnpm dev` locally; hosting is not set up yet
- [Example pages](apps/examples): a product catalogue, an operations dashboard, an analytics dashboard, team management and checkout, built only with heliumui (`pnpm --filter examples dev`)

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Security

Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md). Do not open public issues for them.

## License

[MIT](LICENSE)
