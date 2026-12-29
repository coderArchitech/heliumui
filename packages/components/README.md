# @heliumui/ui

Framework-agnostic `ui-*` web components built on [Lit](https://lit.dev): small, fast, form-associated and accessible. They work in plain HTML, React, Angular, Vue, Svelte or any other framework.

> **Pre-release.** This package is at `0.0.0` and not published to npm yet. Three elements are `@status beta` and 72 `experimental`, so their APIs may change before 1.0. To use it today, build it from the [heliumui repository](https://github.com/coderArchitech/heliumui#using-the-packages-before-they-are-published).

## Install

```sh
npm install @heliumui/ui @heliumui/tokens
```

Dependencies: `lit` and `@heliumui/core` (installed with it). Also install `@heliumui/tokens` and load one of its CSS files: the components read their colours, spacing, sizes and motion from its custom properties and have no built-in theme.

## Use

```ts
import '@heliumui/tokens/all.css'; // theme tokens (light, dark, high contrast, densities)
import '@heliumui/ui/styles/global.css'; // hides elements until defined and reserves their size
import '@heliumui/ui/input'; // defines <ui-input>
import '@heliumui/ui/checkbox'; // defines <ui-checkbox>
import '@heliumui/ui/button'; // defines <ui-button>
```

```html
<form>
  <ui-input label="Email" type="email" name="email" hint="We never share it." required clearable></ui-input>
  <ui-checkbox label="Accept terms" name="terms" required></ui-checkbox>
  <ui-button type="submit" variant="primary">Submit</ui-button>
</form>
```

The inputs are form-associated custom elements: their values appear in `FormData`, they validate with the browser's constraint validation, and they follow `form.reset()` and `<fieldset disabled>`. They fire native `input` and `change` events, only on user interaction, never when a property is set from code.

### From a CDN (no build)

The tarball contains a `cdn/` folder (Lit and core bundled and minified), served by jsDelivr and unpkg:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@heliumui/tokens@VERSION/dist/all.css" />
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@heliumui/ui@VERSION/dist/styles/global.css" />
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@heliumui/ui@VERSION/cdn/autoloader.js"
  integrity="sha384-…"
  crossorigin="anonymous"
></script>
```

The autoloader loads `cdn/components/<name>.js` the first time a tag appears. `<ui-icon name="…">` loads `cdn/icons/<name>.svg` (the `@heliumui/icons` set) with no registration. Pin an exact `VERSION`; `cdn/sri.json` lists the `sha384` hash of every script (the autoloader, each component and the shared chunks). The `integrity` attribute covers the autoloader itself; the files it imports can be pinned through an import map's `integrity` field, or by self-hosting `cdn/`.

## Components

75 elements, grouped as on the docs site. Each entry point (`@heliumui/ui/<name>`) defines one element and its children (`@heliumui/ui/select` defines `ui-select`, `ui-option` and `ui-option-group`). `ui-button`, `ui-checkbox` and `ui-input` are `beta`; every other element is `experimental`.

| Category | Elements |
| --- | --- |
| Actions | `<ui-button>`, `<ui-button-group>`, `<ui-icon-button>`, `<ui-split-button>` |
| Data display | `<ui-avatar>`, `<ui-avatar-group>`, `<ui-badge>`, `<ui-data-grid>`, `<ui-description-list>`, `<ui-format-date>`, `<ui-format-number>`, `<ui-list>`, `<ui-relative-time>`, `<ui-stat>`, `<ui-table>`, `<ui-tag>`, `<ui-tree>`, `<ui-tree-item>`, `<ui-virtual-list>` |
| Feedback | `<ui-alert>`, `<ui-empty-state>`, `<ui-progress>`, `<ui-skeleton>`, `<ui-spinner>`, `<ui-toast>`, `<ui-toast-region>` |
| Forms | `<ui-calendar>`, `<ui-checkbox>`, `<ui-checkbox-group>`, `<ui-combobox>`, `<ui-date-picker>`, `<ui-date-range-picker>`, `<ui-field>`, `<ui-file-upload>`, `<ui-input>`, `<ui-multi-select>`, `<ui-number-input>`, `<ui-radio-group>`, `<ui-radio>`, `<ui-segmented-control>`, `<ui-segment>`, `<ui-select>`, `<ui-option>`, `<ui-option-group>`, `<ui-switch>`, `<ui-textarea>` |
| Layout | `<ui-app-shell>`, `<ui-card>`, `<ui-divider>`, `<ui-grid>`, `<ui-stack>` |
| Media | `<ui-icon>` |
| Navigation | `<ui-accordion>`, `<ui-breadcrumbs>`, `<ui-breadcrumb-item>`, `<ui-details>`, `<ui-link>`, `<ui-pagination>`, `<ui-side-nav>`, `<ui-side-nav-group>`, `<ui-side-nav-item>`, `<ui-stepper>`, `<ui-step>`, `<ui-tabs>`, `<ui-tab>`, `<ui-tab-panel>` |
| Overlays | `<ui-dialog>`, `<ui-drawer>`, `<ui-menu>`, `<ui-menu-group>`, `<ui-menu-item>`, `<ui-popover>`, `<ui-tooltip>` |
| Utilities | `<ui-theme>`, `<ui-visually-hidden>` |

The 14 form controls (checkbox, checkbox group, combobox, date picker, date range picker, file upload, input, multi-select, number input, radio group, segmented control, select, switch, textarea) are form-associated. Status, size tier, measured size and framework wrappers of every element are in the [heliumui README](https://github.com/coderArchitech/heliumui#components); attributes, properties, events, slots, CSS parts, custom properties, custom states and keyboard maps are in `custom-elements.json` and on each element's docs page.

`@heliumui/ui/icon` also exports `registerIcons({ name: svg })` (for example with `@heliumui/icons`), `setIconResolver(name => Promise<string>)` and `ICON_POLICY`. Every SVG is sanitised and parsed through the `heliumui-icons` Trusted Types policy; under `require-trusted-types-for 'script'` allow it next to Lit's: `trusted-types lit-html heliumui-icons`.

From `pnpm size`, min + brotli: the shared runtime (Lit and every `@heliumui/core` module the components use) adds 12.44 kB once, of which the base (Lit, element, forms, registration, slots, glyphs, styles) is 6.97 kB. On top of it, an element adds 232 B (`ui-visually-hidden`) to 4.77 kB (`ui-combobox`), and 12.96 kB for `ui-data-grid`. All 40 P0 elements together, with the shared runtime, come to 33.22 kB. The Storybook docs pages run with `pnpm dev` in the repository.

## Entry points

| Import | What it is |
| --- | --- |
| `@heliumui/ui/<name>` | Defines `<ui-<name>>` and exports its class and types (`UiButton`, `ButtonVariant`, `buttonKeyboard`, …) |
| `@heliumui/ui/<name>/class` | The class only, without defining the element: for custom tag prefixes (`defineWithPrefix` from `@heliumui/core/define`) and scoped registries |
| `@heliumui/ui` | Root entry; empty. Import components by subpath |
| `@heliumui/ui/styles/global.css` | `:not(:defined)` rules that hide elements until they upgrade and reserve their size (no layout shift) |
| `@heliumui/ui/styles/layout.css` | The `ui-stack` layout as CSS classes (`ui-stack`, `ui-stack-row`, `ui-stack-gap-sm`, …) in `@layer ui.utilities`, for markup without the custom element |
| `@heliumui/ui/translations/<code>.js` | Translation packs for the built-in strings (`ar`, `de`, `es`, `fr`, `he`, `it`, `ja`, `nl`, `pt`, `zh`; machine-drafted, awaiting native-speaker review). Pass the default export to `registerTranslation` from `@heliumui/core/localize` |
| `@heliumui/ui/custom-elements.json` | The [Custom Elements Manifest](https://custom-elements-manifest.open-wc.org) |
| `@heliumui/ui/jsx` | JSX types for the raw tags (React 19 and other JSX frameworks) |
| `@heliumui/ui/svelte` | Svelte 5 types for the raw tags (augments `svelte/elements`) |
| `@heliumui/ui/vscode.html-data.json`, `vscode.css-data.json`, `web-types.json` | Editor completions for VS Code and JetBrains IDEs |
| `@heliumui/ui/cdn/…` | The CDN build (files, not package exports) |

Registering a tag twice with a different class keeps the first definition (and warns once in development builds). Every module can be imported on a server (no `window` or `document` at import time).

## Framework adapters

Raw tags work in every framework. For typed props, framework-native events and two-way form binding use [`@heliumui/react`](../react), [`@heliumui/angular`](../angular) or [`@heliumui/vue`](../vue).

## Theming

Components read `--ui-*` tokens from [`@heliumui/tokens`](../tokens), and each one has its own hooks (`--ui-button-radius`, `--ui-input-bg`, …) and `::part()` names. Set `data-ui-theme` (`light`, `dark`, `high-contrast`) and `data-ui-density` (`compact`, `comfortable`, `spacious`) on any ancestor.

## Browser support

The last two major versions of Chrome, Edge, Firefox and Safari (macOS and iOS), plus the current Firefox ESR. ESM only, ES2022, no polyfills.

## Links

- [heliumui README](https://github.com/coderArchitech/heliumui#readme): quick starts for every framework, theming, accessibility
- [Contributing](https://github.com/coderArchitech/heliumui/blob/main/CONTRIBUTING.md) · [Security policy](https://github.com/coderArchitech/heliumui/blob/main/SECURITY.md)

## License

MIT
