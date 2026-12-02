# New component generator (`pnpm new:component`)

`pnpm new:component <name>` scaffolds a `ui-*` component skeleton (TDD §27, task P0-20). It is a [plop](https://plopjs.com) generator: [`scripts/new-component/plopfile.js`](../../scripts/new-component/plopfile.js) with Handlebars templates in `scripts/new-component/templates/`.

```sh
pnpm new:component date-picker                                   # asks for the summary and size tier
pnpm new:component date-picker "Lets people pick a date." medium # no prompts
```

The name is kebab-case without the `ui-` prefix (`ui-date-picker`, `DatePicker` and `date picker` are normalised to `date-picker`). The generator stops if `packages/components/src/<name>` exists.

## What it writes

| File | Contents |
| --- | --- |
| `packages/components/src/<name>/<name>.ts` | `Ui<Name> extends UiElement` with the full JSDoc header: summary, `@tag`, `@status experimental`, `@since` (next minor of `@heliumui/ui`), `@size`, default `@slot`, one `@cssprop` |
| `packages/components/src/<name>/<name>.styles.ts` | Token-driven host styles with a `forced-colors` block |
| `packages/components/src/<name>/define.ts` | `define('ui-<name>', Ui<Name>)` and the `HTMLElementTagNameMap` entry |
| `packages/components/src/<name>/<name>.test.ts` | Browser tests: the tag is defined, slotted content renders |
| `packages/components/src/<name>/<name>.stories.ts` | `Default` story under `Experimental/` |
| `apps/docs/docs/<name>.mdx` | Docs page with every required section (overview, playground, variants, framework tabs, API tables, accessibility, do and don't, related, changelog) |

Then it runs `pnpm codegen`, which adds the **exports entries** (`./<name>`, `./<name>/class`) to `packages/components/package.json` and the **size-limit entry** for the `@size` tier to `.size-limit.json` (simple 1.5 kB, medium 4 kB, complex 20 kB). Those files are generated from the manifest ([codegen.md](codegen.md)), so the generator never edits them itself. Set `NEW_COMPONENT_SKIP_CODEGEN=1` to skip that step.

The skeleton passes `pnpm lint`, `pnpm codegen:check`, its browser test and `pnpm size` as generated. Next, follow the `new-component` skill (`.claude/skills/new-component/SKILL.md`): API from the RFC, semantics, keyboard map, full tests, stories and docs.

## Differences from the TDD

- The generator does not take a component "type" (control, composite, overlay, form): the skeleton is the shared minimum, and the skill explains each pattern. Adding typed variants later is a template change.
- Until Storybook exists (P0-40), the story uses no Storybook imports (plain CSF objects, so it type-checks), and the MDX page imports doc blocks (`../blocks`) that P0-41 adds. `apps/docs/docs/` is created by the first generated component; it has no `package.json`, so pnpm and `check-deps` ignore it. When P0-40 lands, move the story template to `@wc-toolkit/storybook-helpers` args.
- The plopfile lives in `scripts/new-component/` rather than the repo root, so the root script passes `--plopfile` and `--dest .`.

## Tests

`scripts/new-component/new-component.test.ts` (Vitest `node` project) renders the generator into a temporary workspace with plop's `--dest`, checks the files, then runs the real codegen pipeline on them: no JSDoc completeness problems, the exports entries and the size tier are produced.
