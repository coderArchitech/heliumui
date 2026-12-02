---
name: storybook-stories
description: Write Storybook 10 stories, play-function interaction tests and MDX docs pages for ui-* components (web-components-vite, args from the Custom Elements Manifest, axe a11y checks, theme/density/RTL globals). Use when asked to add or fix stories, *.stories.ts files, interaction tests, play functions, Storybook docs or a component's MDX page.
---

# Storybook stories and docs

Source of truth: `wiki/TDD Lightweight Framework-Agnostic Component Library.md` §22 (Storybook), §21 (stories as tests, visual regression), §12 (a11y), and PRD "Storybook, documentation and Vercel deployment".

## Facts about the setup

- Storybook 10, framework `@storybook/web-components-vite`, app in `apps/docs`.
- Stories sit next to components: `packages/components/src/<name>/<name>.stories.ts`. MDX pages in `apps/docs/docs/<name>.mdx`.
- Args, argTypes and API tables come from the Custom Elements Manifest via `@wc-toolkit/storybook-helpers` — **don't hand-write argTypes** for documented props. If a control is missing, fix the component's JSDoc and run `pnpm codegen`.
- Every story runs as a Vitest test (the `storybook` project): it must render, its `play` function must pass, and axe runs with `parameters.a11y.test = 'error'`.
- Toolbar globals: `theme` (light/dark/high-contrast), `density` (compact/comfortable/spacious), `dir` (ltr/rtl), `locale` (en/de/ar/pseudo). CI sweeps themes, so stories must not hard-code a theme.

## Story file template

```ts
import { html } from 'lit';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { expect, fn, userEvent } from 'storybook/test';
import '@acme/ui/<name>';       // the define entry, as consumers import it

const { args, argTypes, template } = getStorybookHelpers('ui-<name>');

export default {
  title: '<Category>/<Name>',   // Actions, Forms, Overlays, Navigation, Data display, Feedback, Layout
  component: 'ui-<name>',
  args,
  argTypes,
  render: (a) => template(a, 'Default content'),
};

export const Default = {};

export const Variants = {
  render: () => html`
    <ui-<name> variant="primary">Primary</ui-<name>>
    <ui-<name> variant="secondary">Secondary</ui-<name>>`,
};

export const Disabled = { args: { disabled: true } };

export const KeyboardInteraction = {
  play: async ({ canvas }) => {
    const control = canvas.getByRole('<role>', { name: /default content/i });
    await userEvent.tab();
    await expect(control).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(control).toHaveAttribute('aria-pressed', 'true');
  },
};
```

## Which stories to write

Cover **every variant and every state**, because each story is also an a11y test and a visual baseline:

- `Default` (playground driven by controls).
- One story per variant group and size group (render them side by side).
- States: `Disabled`, `Readonly`, `Loading`, `Invalid` (with the error visible — trigger it in `play`), `Open` for overlays, `Checked`/`Selected` for toggles.
- Slots: `WithPrefixAndSuffix`, rich `label`/`hint` slot content.
- Edge content: long text / overflow, empty state.
- `RTL` (set `globals: { dir: 'rtl' }`) when layout or arrows differ.
- `InForm` for input components: a `<form>` with submit + reset buttons; `play` submits, asserts the error, fills the value, resets.
- Interaction stories with `play` for: keyboard map, open/close, selection, validation.

## Play function rules

- Use `canvas` queries by role and accessible name; never `shadowRoot.querySelector` except to assert a part.
- Use `userEvent` from `storybook/test`; `await` every interaction and assertion.
- Spy on events with `fn()` passed as an arg or listener, and assert calls — including that programmatic changes fire nothing.
- No `setTimeout`. For overlays/animations wait with `await expect(...)` (retrying) or the element's `updateComplete`.
- Keep `play` deterministic: no random data, no `Date.now()` without a fixed value.

## Accessibility

- Don't disable axe. If a rule is a genuine false positive, scope it narrowly (`parameters.a11y.config.rules`) with a comment explaining why and a link to the issue.
- Icon-only examples always have `label`.

## MDX docs page

`apps/docs/docs/<name>.mdx` must have every section (CI fails otherwise): **overview, playground, variants, framework tabs, API tables, accessibility, do and don't, related components, changelog**. Use the custom blocks rather than hand-written tables:

```mdx
import { Meta, Canvas } from '@storybook/addon-docs/blocks';
import { FrameworkTabs, ApiTables, KeyboardTable, StatusBadge, SizeBadge } from '../blocks';
import * as Stories from '../../../packages/components/src/<name>/<name>.stories';

<Meta of={Stories} />
# <Name> <StatusBadge tag="ui-<name>" /> <SizeBadge tag="ui-<name>" />
```

The accessibility section states: the role(s), how it's labelled, the keyboard table (`<KeyboardTable>` from the exported key map), and screen-reader notes. Components with `@status experimental` are grouped under "Experimental".

## Verify

- `pnpm dev` → open `localhost:6006`, check the component under each theme, density and RTL.
- `pnpm vitest --project=storybook packages/components/src/<name>` → all stories render, `play` passes, 0 axe violations.

Report the commands you ran and their results.
