# Spike S8: screenshot determinism

| | |
| --- | --- |
| Task | P0-12 (TDD §21, §28; open decision in §29) |
| Date | 2026-12-03 |
| Outcome | **Self-hosted Vitest screenshots** (the TDD default), with baselines generated only in the Playwright Docker image and Chromium launched with `--disable-partial-raster`. Recorded in [ADR-010](../adr/0010-self-hosted-vitest-visual-tests.md). Docker could not run in this container: the image setup is designed below and must be confirmed in CI. |

## Question

TDD §21 plans `toMatchScreenshot()` on every story × theme × direction, taken in the official Playwright Docker image with per-engine baselines; Chromatic is the alternative (TDD §29). Are screenshots of our components byte-identical across repeated runs and fresh browser processes, and what has to be pinned?

## What ran here

- **Docker:** the client is installed but no daemon is running, and starting one is not allowed in this container. The three-engine run in the Playwright image could not be done.
- **Engines:** only Chromium (158.0.8127.36) is installed; Firefox and WebKit are not.
- So the spike tested determinism in Chromium directly, with [`scripts/s8-screenshot-determinism.mjs`](scripts/s8-screenshot-determinism.mjs): `ui-button`, `ui-input` (with a shown error) and `ui-checkbox` in five variants (light, dark, RTL, forced colours, light at 2× device scale), 3 fresh browser launches × 5 element screenshots each (Playwright `screenshot({ animations: 'disabled', caret: 'hide' })`), SHA-256 of every PNG.
- And a short trial of the planned tool: a Vitest Browser Mode test with `expect(locator).toMatchScreenshot()`, run four times.

```sh
pnpm turbo run build --filter=@heliumui/ui...
PW_CHROMIUM_PATH=/path/to/chromium node docs/spikes/scripts/s8-screenshot-determinism.mjs
```

## Results (Chromium 158)

| Variant | Default flags: distinct PNGs of 15 | `--disable-partial-raster`: distinct of 15 |
| --- | --- | --- |
| light | **2** | 1 |
| dark | **2** | 1 |
| RTL | 1 | 1 |
| forced colours | 1 | 1 |
| light @2× | 1 | 1 |

- With default flags, light and dark alternated between two images on **every** page (shot 1, 3, 5 vs 2, 4), the same pair in every browser launch. The difference is 26 pixels changing by one step in one channel, on anti-aliased edges: Chromium's partial raster re-rasterizes only the invalidated tiles on the next capture.
- `--disable-partial-raster` made every variant byte-identical across all launches. `--disable-gpu`, `--disable-gpu-rasterization` and `--font-render-hinting=none` did not help on their own.
- Vitest `toMatchScreenshot()`: the first run writes the baseline (`__screenshots__/<file>/<name>-chromium-linux.png`) and fails, as designed; the next three runs passed with and without the flag, because Vitest retakes the screenshot until two consecutive captures match before comparing. The flag still matters: it removes the retries and the chance of a baseline captured in the "other" state.

## Font finding

The tokens set `--ui-font-family-sans: system-ui, -apple-system, 'Segoe UI', Roboto, …`. `system-ui` resolves to whatever the machine has (here fontconfig picks Inter), so a screenshot taken on a laptop and one taken in CI differ in every glyph. That is why baselines may only come from the Docker image, where the font set is fixed. A local run outside the image is for looking, not for updating baselines.

## Designed setup (to confirm in CI)

1. **Image:** `mcr.microsoft.com/playwright:v<version>-noble`, the same version as `@playwright/test` in the root `package.json` (1.65.1 now). It ships Chromium, Firefox and WebKit with their system libraries and a fixed font set. Renovate (R-06) bumps the image together with Playwright, and the bump PR regenerates baselines (`update-snapshots` label, R-05).
2. **Vitest project `visual`:** Browser Mode, Playwright provider, Chromium, Firefox and WebKit instances, `include: ['packages/components/src/**/*.visual.test.ts']` (or the stories through the `storybook` project), Chromium `launchOptions.args: ['--disable-partial-raster']`, `toMatchScreenshot` comparator `pixelmatch` with threshold 0 for Chromium and a small `allowedMismatchedPixelRatio` only if Firefox or WebKit show the same kind of edge noise.
3. **Baselines:** one per engine and platform (`-chromium-linux`, `-firefox-linux`, `-webkit-linux` suffixes, Vitest's default naming), committed next to the tests.
4. **CI:** the visual job runs inside the image (`container: mcr.microsoft.com/playwright:v1.65.1-noble` in `ci.yml`), after `pnpm build`. Local: `docker run --rm --ipc=host -v "$PWD":/work -w /work mcr.microsoft.com/playwright:v1.65.1-noble pnpm vitest --project=visual`.
5. **Determinism checks before turning it on:** run the visual project three times in the image per engine; it must pass with no retries. Record any engine-specific flags in ADR-010.

## Left for people / CI

- Run the designed setup in the Playwright image (needs Docker or a CI runner): three engines, three repeats.
- Confirm Firefox and WebKit determinism; nothing was measured for them here.

## Recommendation

Self-hosted Vitest screenshots (TDD default). Chromium is deterministic with one flag, Vitest already guards against unstable captures, and the remaining risk (fonts, engine builds) is removed by generating baselines only in the pinned image. Chromatic adds a hosted review UI and cost but does not remove those causes; revisit only if the three-engine CI run proves flaky.
