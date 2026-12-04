# @heliumui/icons

48 SVG icons for heliumui (24 × 24 outline, `currentColor` stroke): one tree-shakable ES module per icon, plain SVG files for CDNs and `<img>`, and `icons.json` metadata for search and galleries.

> **Pre-release.** This package is at `0.0.0` and not published to npm yet.

## Install

```sh
npm install @heliumui/icons
```

No dependencies and no peer dependencies.

## Use

Each icon module's default export is the SVG markup as a string:

```ts
import { check, chevronDown } from '@heliumui/icons'; // named exports, tree-shakable
import close from '@heliumui/icons/close'; // one icon per module
```

The plain SVG files work wherever an image URL does:

```html
<img src="https://cdn.jsdelivr.net/npm/@heliumui/icons@VERSION/dist/svg/check.svg" alt="" width="16" height="16" />
```

Render them with `<ui-icon>` from `@heliumui/ui`, which sanitises each string and parses it through the `heliumui-icons` Trusted Types policy:

```ts
import { registerIcons } from '@heliumui/ui/icon';
import { save, mail, chevronDown } from '@heliumui/icons';

registerIcons({ save, mail, 'chevron-down': chevronDown });
```

```html
<ui-icon name="save"></ui-icon>
<ui-icon name="mail" label="Email"></ui-icon>
```

The CDN build of `@heliumui/ui` ships these SVG files as `cdn/icons/<name>.svg` and loads them by name, with no registration. Every icon is checked against an element and attribute allowlist before and after optimisation, so the strings contain no scripts, event handlers or external references.

## Entry points

| Import | What it is |
| --- | --- |
| `@heliumui/icons` | One named export per icon, camel case (`arrowDown`, `externalLink`, `eyeOff`, …), each a `string` |
| `@heliumui/icons/<name>` | One icon as the module's default export (`@heliumui/icons/arrow-down`) |
| `@heliumui/icons/svg/<name>.svg` | The plain SVG file |
| `@heliumui/icons/icons.json` | `{ version, categories, icons: [{ name, export, category, keywords, flip, module, svg, bytes }] }` |

`flip: true` marks direction-implying icons that should mirror in right-to-left layouts.

## Icons

Categories: navigation, actions, status, files, people, communication, time, security.

`arrow-down` `arrow-left` `arrow-right` `arrow-up` `attachment` `bell` `calendar` `check` `chevron-down` `chevron-left` `chevron-right` `chevron-up` `clock` `close` `copy` `download` `edit` `error` `external-link` `eye` `eye-off` `file` `filter` `folder` `help` `home` `info` `layout-grid` `link` `lock` `log-out` `mail` `menu` `minus` `more-horizontal` `more-vertical` `plus` `refresh` `save` `search` `settings` `success` `trash` `unlock` `upload` `user` `users` `warning`

## Adding an icon

In the repository: add `src/svg/<name>.svg` and its entry in `src/metadata.json`, then `pnpm --filter @heliumui/icons build`. The build (`scripts/build.ts`, TDD §16) checks and optimises every icon with SVGO and fails without writing anything if one is rejected; `pnpm --filter @heliumui/icons lint` runs the same checks without building (`scripts/check.ts`, the CI gate), and `pnpm --filter @heliumui/icons test` runs the `node --test` suites, including one that checks the built `dist/` against the sources.

## Links

- [heliumui README](https://github.com/coderArchitech/heliumui#readme)
- [Contributing](https://github.com/coderArchitech/heliumui/blob/main/CONTRIBUTING.md) · [Security policy](https://github.com/coderArchitech/heliumui/blob/main/SECURITY.md)

## License

MIT
