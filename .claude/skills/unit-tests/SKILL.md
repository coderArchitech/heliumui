---
name: unit-tests
description: Write or fix unit and component tests for this library with Vitest 4 — browser tests for ui-* components in Chromium, Firefox and WebKit (Vitest Browser Mode, Playwright provider), Node tests for pure logic, keyboard-map tests and type tests. Use when asked to add, write, fix or improve unit tests, component tests, *.test.ts files, test coverage, or to test a component's forms, keyboard, events or accessibility.
---

# Unit and component tests

Source of truth: `wiki/TDD Lightweight Framework-Agnostic Component Library.md` §21 (testing), §10 (forms), §12 (accessibility), and the PRD "Definition of Done" (≥ 90% line coverage in all three engines).

## Where tests go

One root `vitest.config.ts` with three projects:

| Project | Runs | Files |
| --- | --- | --- |
| `node` | Pure logic, no DOM | `packages/{tokens,codegen}/**/*.test.ts`, `packages/components/src/data-grid/model/**/*.test.ts` |
| `browser` | Components and core in real Chromium, Firefox, WebKit | `packages/{core,components}/src/**/*.test.ts` |
| `storybook` | Every story + `play` function + axe | `*.stories.ts` → use the `storybook-stories` skill |

A component's test lives next to it: `packages/components/src/<name>/<name>.test.ts`. Type tests go in `*.test-d.ts` with `expect-type`. Coverage thresholds: 90% lines, 85% branches (istanbul).

## Commands

- Fast loop: `pnpm vitest --project=browser --browser=chromium packages/components/src/<name>`
- All engines for one component: `pnpm vitest --project=browser packages/components/src/<name>`
- Everything affected: `pnpm test`
- Coverage: add `--coverage`

## Test skeleton

```ts
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { html } from 'lit';
import { fixture } from '../../../../tools/test/fixture.js';   // adjust to the repo's alias
import { testKeyboardMap } from '../../../../tools/test/keyboard.js';
import './define.js';
import type { UiSwitch } from './switch.js';
import { switchKeyboard } from './switch.js';

describe('ui-switch', () => {
  test('has an accessible name from the label attribute', async () => {
    await fixture(html`<ui-switch label="Wi-Fi"></ui-switch>`);
    await expect.element(page.getByRole('switch', { name: 'Wi-Fi' })).toBeVisible();
  });
});
```

`fixture()` renders into a fresh host and awaits `updateComplete` (TDD §21). If `tools/test/fixture.ts` or `testKeyboardMap` don't exist yet, create them from the TDD shape rather than inlining equivalents in each test.

## Rules

- **Query by role and accessible name** (`page.getByRole('button', { name: 'Save' })`). That proves names compute through Shadow DOM. Reach into `shadowRoot` only to assert a `part` exists.
- **Interact with `userEvent`** (real browser events), not `el.click()` / synthetic `dispatchEvent`, when testing user behaviour.
- **Await updates:** `await el.updateComplete` after setting properties; use `expect.element(...)` (auto-retrying) for DOM assertions.
- **No retries, no sleeps.** Wait on `updateComplete`, events or `expect.element`, never `setTimeout`. Tests must pass in all three engines; don't skip an engine without a linked issue.
- **One behaviour per test**, named as a sentence about behaviour (`'fires change only when the user toggles'`).
- Clean up anything global you add (listeners, `document.dir`, `lang`).

## What every component test file covers

1. **Rendering & defaults** — default prop values, reflected attributes, parts present, empty named-slot wrappers not rendered.
2. **Props** — each prop changes output; primitives reflect; `disabled` blocks interaction.
3. **Events** — fire on user interaction with the right `detail`, bubble and are composed (listen on `document`). **And: setting the property from code fires nothing**:
   ```ts
   const spy = vi.fn(); el.addEventListener('change', spy);
   el.checked = true; await el.updateComplete;
   expect(spy).not.toHaveBeenCalled();
   ```
   Cancelable events: `preventDefault()` stops the default action.
4. **Accessibility** — role + name; `aria-*` states (`aria-invalid`, `aria-expanded`, `aria-busy`); icon-only without `label` warns (spy on `console.warn` in dev).
5. **Keyboard** — `await testKeyboardMap(el, <name>Keyboard)` covers every exported entry; add explicit RTL arrow tests with `dir="rtl"`.
6. **Focus** — `el.focus()` lands on the inner control (`delegatesFocus`); overlays return focus on close.
7. **Forms (input components)** — inside a `<form>`:
   - value appears in `new FormData(form)` under `name` (and matches the "Form value by component" table in TDD §10);
   - `form.reset()` restores `defaultValue`;
   - `required` → `form.checkValidity() === false`; no error shown before interaction; error shown after blur or `form.requestSubmit()`; `:state(user-invalid)` / `data-user-invalid` toggles;
   - `setCustomValidity('x')` surfaces `x`;
   - disabled `<fieldset>` disables the control and drops it from `FormData`.
8. **Overlays** — opens/closes, Escape and outside click (auto popovers), `ui-open`/`ui-close` emitted, cancelling `ui-close` keeps it open, focus restored.
9. **RTL / i18n** — logical layout under `dir="rtl"`; built-in strings come from the localiser.
10. **Lifecycle** — removing the element removes global listeners (spy on `document.addEventListener`/`removeEventListener`).

## Node tests

For pure modules (token transforms, codegen, grid model): plain `vitest` with `environment: 'node'`, no DOM. Test inputs → outputs; snapshot generated code only when the snapshot is small and reviewed.

## Type tests (`*.test-d.ts`)

```ts
import { expectTypeOf } from 'expect-type';
expectTypeOf<HTMLElementTagNameMap['ui-switch']>().toEqualTypeOf<UiSwitch>();
```

Use for adapter prop types (React wrapper accepts `onInput`, rejects unknown props) and the tag-name map.

## Done when

Tests pass in Chromium, Firefox and WebKit, coverage for the component is ≥ 90% lines / 85% branches, and you have reported the exact commands run and their results (including any failures).
