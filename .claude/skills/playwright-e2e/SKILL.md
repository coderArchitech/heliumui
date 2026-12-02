---
name: playwright-e2e
description: Write Playwright tests for this library — cross-framework end-to-end specs in e2e/ that run one scenario against the React, Next, Angular, Vue and plain-HTML/CDN playgrounds, plus visual-regression screenshots, CSP checks and memory-leak runs. Use when asked for Playwright tests, e2e tests, playground scenarios, cross-framework or adapter tests, screenshot/visual tests, or to verify a component in React/Angular/Vue.
---

# Playwright end-to-end and visual tests

Source of truth: `wiki/TDD Lightweight Framework-Agnostic Component Library.md` §21 (cross-framework e2e, visual regression, memory), §15 (adapters and playground matrix), §26 (CSP).

Component behaviour belongs in `unit-tests` (Vitest Browser Mode). Use Playwright Test for what only shows up **inside a real app**: adapter property/event/form binding, framework change detection, SSR, CDN autoload, CSP and long-running memory.

## Layout

```text
apps/playground-react/     React 18 + 19 (Vite), Next.js App Router
apps/playground-angular/   current + previous major, Zone.js and zoneless
apps/playground-vue/       Vue 3, Nuxt smoke
apps/playground-html/      no build, CDN autoloader, strict CSP
e2e/
  playwright.config.ts     one project per playground
  <scenario>.spec.ts       one spec per scenario, runs against every project
```

Projects: `react18`, `react19`, `next`, `angular`, `angular-zoneless`, `vue`, `html-cdn`. Each project's `use.baseURL` points at its playground.

**The contract:** every playground renders the same scenario page at the same route with the same `data-testid`s. That is what lets one spec cover all frameworks. When you add a scenario, add the page to **every** playground (React, Angular, Vue, HTML) — a scenario missing from one playground is incomplete.

## Adding a scenario

1. Pick a route: `/scenarios/<component>-<flow>` (e.g. `/scenarios/select-form`).
2. Implement it in each playground using that framework's idiom and the **generated adapter** (React wrapper, Angular standalone component + `ControlValueAccessor`, Vue wrapper with `v-model`, raw tags in HTML). Expose results in the DOM with test IDs (e.g. `<output data-testid="form-result">` showing submitted JSON, `data-testid="event-log"`).
3. Write the spec once:

```ts
import { test, expect } from '@playwright/test';

test.describe('select in a form', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/scenarios/select-form'); });

  test('binds value both ways and submits it', async ({ page }) => {
    const select = page.getByRole('combobox', { name: 'Country' });
    await select.click();
    await page.getByRole('option', { name: 'Germany' }).click();
    await expect(page.getByTestId('bound-value')).toHaveText('de');      // framework state updated
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.getByTestId('form-result')).toContainText('"country":"de"');
  });

  test('shows validation only after a submit attempt', async ({ page }) => {
    await expect(page.getByText('Please select an item')).toBeHidden();
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.getByRole('combobox', { name: 'Country' })).toHaveAttribute('aria-invalid', 'true');
  });
});
```

4. Skip only with a reason: `test.skip(testInfo.project.name === 'html-cdn', 'no framework state to bind')`.

## What scenarios must cover (per TDD §15 matrix)

- **React:** props set as properties, events via `on*` props, controlled form (`value` from state every render), dialog flow, SSR smoke on `next` (no hydration-mismatch warnings in console).
- **Angular:** Reactive Forms and `ngModel` validation states, OnPush updates, events; both Zone.js and zoneless.
- **Vue:** `v-model` on every form control, slots, events.
- **HTML/CDN:** autoloader defines tags on demand, `FormData` from a native form, **no CSP violation reports** (listen for `securitypolicyviolation` and fail on any).

## Rules

- Locate by role + accessible name, then `getByTestId` for playground-owned output. Never CSS-select into shadow roots; Playwright locators pierce open shadow DOM already.
- Web-first assertions only (`await expect(locator).toHave...`); no `waitForTimeout`.
- Fail on console errors: attach `page.on('console')` / `page.on('pageerror')` in a shared fixture and assert none at the end.
- Independent tests — no ordering, no shared state between tests.
- CI gives one retry and records traces on failure; locally there are no retries. A flaky test is a bug.

## Visual regression

Screenshots are taken by **Vitest Browser Mode** (Playwright provider) against stories, not by Playwright Test:

```ts
await expect(page.getByTestId('story-root')).toMatchScreenshot();
```

- Matrix: every story × light/dark × LTR/RTL, plus forced colours for a subset.
- Run only inside the official Playwright Docker image, so fonts match; baselines are committed per engine.
- Never update baselines locally to make a test pass. Updates go through the `update-snapshots` PR label workflow, and the diff gets reviewed.

## Memory (nightly)

Playwright + CDP heap snapshots: e.g. 1,000 dialog open/close cycles must leave the heap within 5% of the start. Force GC (`HeapProfiler.collectGarbage`) before each snapshot.

## Commands

- `pnpm --filter playground-<fw> dev` — run a playground against local builds.
- `pnpm exec playwright test -c e2e/playwright.config.ts --project=react19 e2e/<scenario>.spec.ts` — one framework.
- Drop `--project` to run every framework; add `--ui` or `--trace on` to debug.

Report the commands you ran, which projects passed, and any failures with the trace path.
