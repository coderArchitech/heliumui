# @heliumui/ui

Framework-agnostic `ui-*` web components built on [Lit](https://lit.dev): small, fast, form-associated and accessible. They work in plain HTML, React, Angular, Vue, Svelte or any other framework.

> **Pre-release.** This package is at `0.0.0` and not published to npm yet; the components are `@status beta` and their API may change before 1.0. To use it today, build it from the [heliumui repository](https://github.com/coderArchitech/heliumui#using-the-packages-before-they-are-published).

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

| Element | Status | Attributes | Events | Slots | Size (incremental, min + brotli) |
| --- | --- | --- | --- | --- | --- |
| `<ui-badge>` | experimental | `variant` (`neutral` default, `info`, `success`, `warning`, `danger`), `size`, `count`, `max`, `dot`, `label` | – | default | 816 B |
| `<ui-button>` | beta | `variant` (`primary`, `secondary`, `tertiary`, `danger`, `ghost`), `size` (`sm`, `md`, `lg`), `disabled`, `loading`, `type` (`button` default, `submit`, `reset`), `name`, `value`, `href`, `target` | native `click` | default, `prefix`, `suffix` | 1.49 kB |
| `<ui-input>` | beta | `label`, `hint`, `type` (`text`, `email`, `password`, `search`, `tel`, `url`), `size`, `placeholder`, `minlength`, `maxlength`, `pattern`, `autocomplete`, `clearable`, `name`, `value`, `disabled`, `required`, `readonly` | `input`, `change` | `label`, `hint`, `prefix`, `suffix` | 1.92 kB |
| `<ui-checkbox>` | beta | `label`, `hint`, `size`, `checked`, `indeterminate`, `name`, `value`, `disabled`, `required`, `readonly` | `input`, `change` | `label`, `hint` | 1.67 kB |
| `<ui-checkbox-group>` | experimental | `label`, `hint`, `orientation` (`vertical`, `horizontal`), `name`, `disabled`, `required` (at least one), `readonly`; property `values` | `input`, `change` | default (the checkboxes), `label`, `hint` | 1.67 kB |
| `<ui-card>` | experimental | `href` (makes the whole card a link named by its header) | – | default, `media`, `header`, `footer` | 864 B |
| `<ui-divider>` | experimental | `orientation` (`horizontal` default, `vertical`), `label` | – | `label` | 680 B |
| `<ui-field>` | experimental | `label`, `hint`, `error`, `required` (marker) | – | default (the control), `label`, `hint`, `error` | 1.33 kB |
| `<ui-icon>` | experimental | `name`, `label`, `src` | – | – | 1.47 kB |
| `<ui-icon-button>` | experimental | `label` (required), `icon`, `variant` (`ghost` default, `secondary`, `primary`, `danger`), `size`, `disabled` | native `click` | default (icon), `label` | 1.19 kB (+ the icon module, counted in `ui-icon`) |
| `<ui-link>` | experimental | `href`, `target`, `rel`, `variant` (`inline` default, `standalone`), `external` | native `click` | default | 875 B |
| `<ui-progress>` | experimental | `value` (unset: indeterminate), `max` (100), `label` | – | `label` | 968 B |
| `<ui-radio-group>`, `<ui-radio>` | experimental | group: `label`, `hint`, `orientation` (`vertical`, `horizontal`), `value` (initial choice), `name`, `disabled`, `required`, `readonly`; radio: `label`, `value`, `disabled` | `input`, `change` (group) | group: default (the radios), `label`, `hint`; radio: `label` | 2.24 kB (both) |
| `<ui-spinner>` | experimental | `size` (`sm`, `md` default, `lg`), `label` (default: translated "Loading") | – | – | 468 B |
| `<ui-stack>` | experimental | `direction` (`column` default, `row`), `gap` (`none`, `sm`, `md` default, `lg`), `wrap`, `align`, `justify` | – | default | 457 B |
| `<ui-switch>` | experimental | `label`, `hint`, `size`, `checked`, `name`, `value`, `disabled`, `required`, `readonly` | `input`, `change` | `label`, `hint` | 1.79 kB |
| `<ui-tag>` | experimental | `size`, `removable`, `selectable`, `selected`, `disabled` | `ui-remove`, `ui-change` (`{ selected }`, cancelable) | default | 1.19 kB |
| `<ui-textarea>` | experimental | `label`, `hint`, `size`, `placeholder`, `rows`, `resize` (`vertical`, `none`, `auto`), `minlength`, `maxlength` (adds a count), `autocomplete`, `name`, `value`, `disabled`, `required`, `readonly` | `input`, `change` | `label`, `hint` | 1.75 kB |
| `<ui-theme>` | experimental | `data-ui-theme` (`light`, `dark`, `high-contrast`), `data-ui-density` (`compact`, `comfortable`, `spacious`), `data-ui-brand` (properties `theme`, `density`, `brand`) | – | default | 282 B |
| `<ui-visually-hidden>` | experimental | – (content shown while focus is inside) | – | default | 232 B |

`@heliumui/ui/icon` also exports `registerIcons({ name: svg })` (for example with `@heliumui/icons`), `setIconResolver(name => Promise<string>)` and `ICON_POLICY`. Every SVG is sanitised and parsed through the `heliumui-icons` Trusted Types policy; under `require-trusted-types-for 'script'` allow it next to Lit's: `trusted-types lit-html heliumui-icons`.

The shared runtime (Lit and the base of `@heliumui/core`) adds 6.98 kB once; all components together come to 17.34 kB. CSS parts, CSS custom properties, custom states and keyboard maps for each element are in `custom-elements.json` and on the Storybook docs pages (`pnpm dev` in the repository).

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
