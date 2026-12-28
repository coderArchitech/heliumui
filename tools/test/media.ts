/**
 * Media emulation from a browser test: forced colours (Windows High Contrast), reduced motion
 * and colour scheme, through Playwright's `page.emulateMedia()` (the `emulateMedia` command in
 * `commands.ts`). The emulation applies to the whole page, so reset it after the test.
 *
 * @module
 */
import { commands } from 'vitest/browser';

/** The media features Playwright can emulate; `null` turns an emulation off. */
export interface MediaEmulation {
  forcedColors?: 'active' | 'none' | null;
  reducedMotion?: 'reduce' | 'no-preference' | null;
  colorScheme?: 'light' | 'dark' | 'no-preference' | null;
}

declare module 'vitest/browser' {
  interface BrowserCommands {
    emulateMedia: (options: MediaEmulation) => Promise<void>;
  }
}

/** Emulates media features for the page. */
export const emulateMedia = (options: MediaEmulation): Promise<void> =>
  commands.emulateMedia(options);

/**
 * Turns forced colours on or off. Resolves `false` when the engine does not support the
 * emulation (the media query does not follow), so a test can skip instead of passing vacuously.
 */
export async function emulateForcedColors(active: boolean): Promise<boolean> {
  await emulateMedia({ forcedColors: active ? 'active' : null });
  return matchMedia('(forced-colors: active)').matches === active;
}

/**
 * Runs `body` with forced colours on, then turns them off again. Skips the test where the
 * engine cannot emulate them.
 */
export async function withForcedColors(
  context: { skip: (note?: string) => void },
  body: () => unknown,
): Promise<void> {
  try {
    if (!(await emulateForcedColors(true))) context.skip('no forced-colors emulation');
    await body();
  } finally {
    await emulateForcedColors(false);
  }
}

/**
 * Like `withForcedColors`, for tests of `forced-color-adjust` (see `highlightPaint`). Also skips
 * where the engine has no `forced-color-adjust` property (WebKit): it paints no readability
 * backplate either, so the defect these tests guard against cannot occur there.
 */
export async function withForcedHighlight(
  context: { skip: (note?: string) => void },
  body: () => unknown,
): Promise<void> {
  if (!CSS.supports('forced-color-adjust', 'none')) {
    context.skip('no forced-color-adjust (and no readability backplate) in this engine');
  }
  await withForcedColors(context, body);
}

/** The computed value of a CSS system colour (`Highlight`, `CanvasText`, …) in this page. */
export function systemColor(name: string): string {
  const probe = document.createElement('span');
  probe.style.color = name;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

/**
 * How text on `el` is painted in forced colours. On a `Highlight` background the text is
 * readable only with `forced-color-adjust: none`: otherwise Chromium paints its Canvas
 * "readability backplate" behind the `HighlightText`, which hides it.
 */
export const highlightPaint = (el: Element) => {
  const style = getComputedStyle(el);
  return {
    highlight: style.backgroundColor === systemColor('Highlight'),
    adjust: style.forcedColorAdjust,
  };
};
