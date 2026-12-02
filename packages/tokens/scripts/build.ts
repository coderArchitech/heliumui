/**
 * Token build (TDD §6): DTCG sources → Style Dictionary → dist/. Runs the contrast check
 * before writing, so a failing pair fails the build as well as the `test` task.
 *
 *   dist/light.css, dark.css, high-contrast.css   one theme each (+ densities, reduced motion)
 *   dist/all.css                                  every theme, auto dark, densities
 *   dist/tokens.js + tokens.d.ts                  named constants (TDD's tokens.ts)
 *   dist/figma-variables.json                     Figma variables (FR-THEME-9)
 *   dist/tailwind.css                             Tailwind v4 @theme (FR-THEME-8)
 *   dist/tokens.docs.json                         Storybook foundations data
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { runContrastCheck } from './check-contrast.ts';
import { formatCss, formatDocs, formatFigma, formatTailwind, formatTokensJs } from './formats.ts';
import { loadModel, THEMES } from './resolve.ts';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));

export async function build(): Promise<void> {
  const model = await loadModel();
  // Check first, so a failing pair leaves no half-written dist/ behind.
  const contrast = await runContrastCheck(model);
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });
  const write = (file: string, content: string) => writeFileSync(`${DIST}${file}`, content);

  for (const theme of THEMES) write(`${theme}.css`, formatCss(model, [theme]));
  write('all.css', formatCss(model, THEMES));
  const { js, dts } = formatTokensJs(model);
  write('tokens.js', js);
  write('tokens.d.ts', dts);
  write('figma-variables.json', formatFigma(model));
  write('tailwind.css', formatTailwind(model));

  write('tokens.docs.json', formatDocs(model, contrast));
}

if (import.meta.main) {
  await build().catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
