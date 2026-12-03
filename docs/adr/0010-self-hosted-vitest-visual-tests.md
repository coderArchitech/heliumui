---
status: accepted
date: 2026-12-03
decision-makers: Engineering lead (TBD), platform engineering
consulted: Design system designers
informed: Component engineers
---

# ADR-010: Visual regression tests are self-hosted Vitest screenshots taken in the Playwright image

## Context and Problem Statement

TDD §21 plans `toMatchScreenshot()` on every story × light/dark × LTR/RTL (plus forced colours for a subset) with per-engine baselines taken in the Playwright Docker image; TDD §29 lists Chromatic as the alternative, to be decided by spike S8 (screenshot determinism).

## Decision Drivers

* Baselines for Chromium, Firefox and WebKit (`NFR-COMPAT`), not just one engine.
* No flaky failures: a visual diff must mean a real change (CI time target, TDD §23).
* No extra hosted service or per-snapshot cost unless needed.
* Works with the `update-snapshots` label workflow (R-05).

## Considered Options

* Self-hosted Vitest Browser Mode screenshots, baselines committed per engine (TDD default)
* Chromatic

## Decision Outcome

Chosen option: "Self-hosted Vitest screenshots", because spike S8 showed Chromium screenshots of our components are byte-identical across launches once partial raster is off, Vitest itself retakes captures until two match, and the remaining variation (system fonts, browser builds) is removed by generating baselines only in the pinned Playwright image. Details: [spike S8 report](../spikes/s8-screenshot-determinism.md).

Rules:

1. Baselines are generated and compared only inside `mcr.microsoft.com/playwright:v<version>-noble`, the version of `@playwright/test` in the root `package.json`.
2. Chromium runs with `--disable-partial-raster` in the visual project.
3. One baseline per engine and platform (Vitest's default `-<browser>-<platform>` suffix).
4. The visual project must pass three repeated runs per engine in the image, with no retries, before it blocks merges.

### Consequences

* Good, because no new service, account or cost; baselines review in the PR diff.
* Good, because three engines are covered (Chromatic captures in Chromium by default; other browsers cost more).
* Bad, because there is no hosted side-by-side review UI; reviewers use the PR's image diff and Vitest's attachments.
* Bad, because local runs outside the image cannot update baselines (fonts differ: the tokens use `system-ui`).

### Confirmation

The visual job in CI runs in the Playwright container; R-05 (`visual-update.yml`) regenerates baselines in the same image. Firefox and WebKit determinism is still unconfirmed (not installed in the spike container): confirm it in the first CI run, and record any engine flag here.

## Pros and Cons of the Options

### Self-hosted Vitest screenshots

* Good, because the same Vitest config and fixtures as the browser tests.
* Good, because deterministic in Chromium with one flag (15 of 15 identical per variant in S8).
* Bad, because baseline PNGs live in the repository (small: component-sized crops).

### Chromatic

* Good, because a hosted review and approval UI, and TurboSnap.
* Bad, because a paid service and a token in CI; other engines cost extra.
* Bad, because it does not remove the causes S8 found (font resolution, raster mode) for our own Vitest runs.

## More Information

Closes the "Visual testing" item in TDD §29. Revisit if the three-engine run in the image is still flaky after the rules above, or if designers need an approval UI outside GitHub.
