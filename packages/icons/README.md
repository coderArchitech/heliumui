# @heliumui/icons

48 SVG icons for heliumui (24 × 24 outline, `currentColor` stroke): one tree-shakable ES module per icon, plain SVG files for CDNs and `<img>`, and `icons.json` metadata for search and galleries.

> **Pre-release.** This package is at `0.0.0` and not published to npm yet. The `<ui-icon>` component that renders these icons with a sanitiser and a Trusted Types policy is planned (task P1-02) and not built yet.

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

Until `<ui-icon>` exists, insert the markup strings only through your framework's trusted-HTML mechanism; every icon is checked against an element and attribute allowlist before and after optimisation, so the strings contain no scripts, event handlers or external references.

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

In the repository: add `src/svg/<name>.svg` and its entry in `src/metadata.json`, then `pnpm --filter @heliumui/icons build`. The build (`scripts/build.ts`, TDD §16) checks and optimises every icon with SVGO and fails without writing anything if one is rejected; `pnpm --filter @heliumui/icons test` runs the `node --test` suites.

## Links

- [heliumui README](https://github.com/coderArchitech/heliumui#readme)
- [Contributing](https://github.com/coderArchitech/heliumui/blob/main/CONTRIBUTING.md) · [Security policy](https://github.com/coderArchitech/heliumui/blob/main/SECURITY.md)

## License

MIT
