# heliumui
 lightweight component library for B2B web apps. It is built on web standards (Web Components), so one codebase works in React, Angular, Vue, Svelte and plain HTML.

## Development setup

- Node.js 24 LTS (see `.nvmrc`) and pnpm 10 through Corepack (`packageManager` in `package.json`).
- With fnm: `fnm install 24 && fnm use 24 && corepack enable pnpm && pnpm install`.
- Corepack bundled with Node 20 (0.29) fails with `Cannot find matching keyid`; use Node 24.

Packages are published under the `@heliumui` scope; custom elements use the `ui-` prefix. See the naming table in the TDD §1 for how `@acme` placeholders in the wiki map to real package names. The task list is in [`wiki/Task.md`](wiki/Task.md).
