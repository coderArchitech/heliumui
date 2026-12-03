# heliumui

[![CI](https://github.com/coderArchitech/heliumui/actions/workflows/ci.yml/badge.svg)](https://github.com/coderArchitech/heliumui/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A small, fast, framework-agnostic component library for B2B web apps. Components are standard Web Components (custom elements built with [Lit](https://lit.dev)), so one codebase works in React, Angular, Vue, Svelte and plain HTML, with thin generated adapters for framework-native forms and events.

> **Status: pre-release.** Every package is at version `0.0.0` and **nothing is published to npm yet**. The three components that exist are `@status beta`: their API may still change before 1.0. The install commands below are the ones that will work once the packages are published; until then, use the packages [from this workspace](#using-the-packages-before-they-are-published).

## Why heliumui

- **Small.** The shared runtime (Lit plus the base of `@heliumui/core`) is 6.91 kB min + brotli, and each component adds 1.5–2 kB on top. Size budgets are enforced in CI per component.
- **Fast.** Components render without layout reads, ship static constructable stylesheets, and are benchmarked against the base branch on every pull request.
- **Framework-agnostic.** Custom elements work everywhere. React, Angular and Vue get generated wrappers (under 0.3 kB each) for typed props, events and two-way form binding.
- **Native forms.** Inputs are form-associated custom elements: they take part in `<form>`, `FormData`, `form.reset()`, constraint validation and `<fieldset disabled>`.
- **Accessible by design.** Semantics live inside each component's shadow root, keyboard maps follow the WAI-ARIA APG patterns, and every story is checked with axe in light, dark and high contrast.
- **Themeable with tokens.** Every colour, size and motion value is a CSS custom property, with light, dark and high-contrast themes, three densities and runtime brand themes.
- **One runtime dependency.** `lit` is the only runtime dependency of the components.

### Compared with other Web Component libraries

From `pnpm --filter benchmarks compare` ([apps/benchmarks/compare](apps/benchmarks/compare), [method](docs/contributing/benchmarks.md#competitor-comparison)), run on 2026-12-03 in Chromium 158. Bundle: one component's module and everything it imports, Lit included, theme CSS excluded, minified + brotli. Render: median of 21 runs of creating, rendering and laying out 1,000 instances (lower is better).

| Component | heliumui 0.0.0 | Web Awesome 3.15.0 | Shoelace 2.20.1 | Material Web 2.5.0 |
| --- | --- | --- | --- | --- |
| Button, bundle | **7.4 KB** | 33.6 KB | 15.7 KB | 12.6 KB |
| Button, render 1,000 | **60.9 ms** | 116.1 ms | 105.0 ms | 221.1 ms |
| Input, bundle | **8.3 KB** | 33.5 KB | 15.6 KB | 16.6 KB |
| Input, render 1,000 | **84.4 ms** | 155.3 ms | 162.5 ms | 477.8 ms |
| Checkbox, bundle | **8.0 KB** | 28.5 KB | 13.2 KB | 12.1 KB |
| Checkbox, render 1,000 | **78.5 ms** | 225.1 ms | 108.2 ms | 202.0 ms |

Render times depend on the machine; compare the ratios, not the absolute numbers. CI posts the same table on every pull request.

## Components

| Element | Status | Size tier | Incremental size (min + brotli) | Framework wrappers |
| --- | --- | --- | --- | --- |
| `<ui-button>` | beta | simple (1.5 kB) | 1.49 kB | React `Button`, Angular `UiButtonComponent` |
| `<ui-checkbox>` | beta | medium (4 kB) | 1.67 kB | React `Checkbox`, Angular `UiCheckboxComponent` + `UiBooleanValueAccessor`, Vue `UiCheckbox` (`v-model`) |
| `<ui-input>` | beta | medium (4 kB) | 1.92 kB | React `Input`, Angular `UiInputComponent` + `UiTextValueAccessor`, Vue `UiInput` (`v-model`) |

All three together, with the shared runtime: 9.88 kB min + brotli. The full v1 set (about 30 P0 components, then the P1 set including the data grid) is planned in [wiki/Task.md](wiki/Task.md); the data grid's model engine already exists in source but is not exported yet. Status values follow TDD §27: `experimental` → `beta` → `stable`.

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

**SSR:** every module is safe to import on the server (no `window` or `document` at import time). Today components render on the client: Next.js and Nuxt send the tags in the server HTML and the elements upgrade after hydration, and `@heliumui/ui/styles/global.css` reserves their space so there is no layout shift. Declarative Shadow DOM server rendering is planned.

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
- Runtime brand themes from one colour: `createBrandTheme()` and `adoptTheme()` from `@heliumui/tokens/brand`, with a contrast check that throws below 4.5:1.
- Also shipped: a Tailwind v4 theme (`@heliumui/tokens/tailwind.css`), Figma variables and TypeScript constants. Under `prefers-reduced-motion: reduce` every motion duration is 0.

Details: [packages/tokens](packages/tokens/README.md).

## Accessibility and internationalisation

- Target: WCAG 2.2 AA. Every story is tested with axe (violations fail CI) in light, dark and high-contrast; components support `forced-colors`.
- Form controls take a `label` attribute or a `label` slot and log a warning in development builds when they have neither. ARIA never crosses a shadow boundary by ID.
- Keyboard maps follow the APG patterns, are exported as data (`buttonKeyboard`, `inputKeyboard`, `checkboxKeyboard`) and are tested key by key.
- Validation errors appear only after interaction or a submit attempt (`:state(user-invalid)`) and are announced through a polite live region.
- Styles use CSS logical properties only, so `dir="rtl"` works without extra CSS; direction-implying glyphs mirror.
- Built-in strings come from a translation registry (`registerTranslation()` in `@heliumui/core`), selected by the nearest `lang` attribute. The current three components have no built-in strings; later ones (dialog, pagination, date picker) use the registry. Formatting uses the browser's `Intl` APIs, so no locale data ships.
- Still to do before 1.0: manual NVDA and VoiceOver passes and accessibility sign-off for each component (Definition of Done).

## Packages

| Package | Description |
| --- | --- |
| [`@heliumui/ui`](packages/components) | The `ui-*` web components, CDN build, Custom Elements Manifest, JSX/Svelte types and IDE data |
| [`@heliumui/core`](packages/core) | Shared runtime: `UiElement` base class, form association, overlay, presence, localisation, slot, resize and live-region controllers, safe registration |
| [`@heliumui/tokens`](packages/tokens) | Design tokens: theme CSS (light, dark, high contrast), densities, TypeScript constants, Figma variables, Tailwind v4 theme, runtime brand themes |
| [`@heliumui/icons`](packages/icons) | 48 SVG icons as tree-shakable ES modules, plain SVG files and `icons.json` metadata |
| [`@heliumui/react`](packages/react) | React 18/19 wrappers generated with `@lit/react` |
| [`@heliumui/angular`](packages/angular) | Angular standalone proxies and form value accessors |
| [`@heliumui/vue`](packages/vue) | Vue 3 `v-model` wrappers and template types |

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
tools/
  api-diff/     public API diff and semver check
  check-deps/   workspace dependency rules
  test/         shared Vitest browser helpers (test-utils)
e2e/            cross-framework Playwright specs
scripts/        size, pack check, new-component generator
docs/           adr/, contributing/, spikes/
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

More commands and their options: [docs/contributing/tooling.md](docs/contributing/tooling.md).

### Testing

Vitest 4 runs node tests, browser tests in real Chromium, Firefox and WebKit, and every Storybook story (with axe); Playwright runs the same form scenario against the React 18/19, Next.js, Angular (zoneless and Zone.js), Vue, Nuxt and plain-HTML playgrounds. See [docs/contributing/testing.md](docs/contributing/testing.md) and [e2e/README.md](e2e/README.md).

### Releases

[Changesets](https://github.com/changesets/changesets) with one fixed version for every `@heliumui/*` package. Merging the "version packages" PR on `main` publishes to npm under `latest` through npm trusted publishing (OIDC, provenance, no token); majors can go through a `next` prerelease channel. `pnpm api-diff` checks that a changeset's bump matches the API change. The release workflow and the npm organisation are not set up yet (tasks R-01 and P0-09). Details: [docs/contributing/releasing.md](docs/contributing/releasing.md).

## Documentation

- [PRD](wiki/PRD%20Lightweight%20Framework-Agnostic%20Component%20Library.md): requirements, Component API standard, Definition of Done
- [TDD](wiki/TDD%20Lightweight%20Framework-Agnostic%20Component%20Library.md): technical design (the PRD and TDD use `@acme/*` placeholders; TDD §1 maps them to `@heliumui/*`)
- [Task tracker](wiki/Task.md): what is done and what is next
- [Architecture decision records](docs/adr/README.md): ADR-001 to ADR-013
- [Contributor docs](docs/contributing): packages, core, codegen, adapters, testing, docs site, CI, benchmarks, releasing, tooling
- [Phase 0 spike reports](docs/spikes): S1–S8
- Storybook docs site: `pnpm dev` locally; hosting is not set up yet

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Security

Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md). Do not open public issues for them.

## License

[MIT](LICENSE)
