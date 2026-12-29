// Storybook preview (TDD §22): manifest-driven args, token CSS and the theme, density,
// direction and locale toolbar globals. The a11y addon runs axe on every story and reports
// violations as errors, so they fail the `storybook` Vitest project (NFR-A11Y-9).
import type { Decorator, Preview } from '@storybook/web-components-vite';
import { setCustomElementsManifest } from '@storybook/web-components-vite';
import { createPseudoTranslation, registerTranslation } from '@heliumui/core/localize';
import manifest from '@heliumui/ui/custom-elements.json';
import ar from '@heliumui/ui/translations/ar.js';
import de from '@heliumui/ui/translations/de.js';
import es from '@heliumui/ui/translations/es.js';
import fr from '@heliumui/ui/translations/fr.js';
import he from '@heliumui/ui/translations/he.js';
import it from '@heliumui/ui/translations/it.js';
import ja from '@heliumui/ui/translations/ja.js';
import nl from '@heliumui/ui/translations/nl.js';
import pt from '@heliumui/ui/translations/pt.js';
import zh from '@heliumui/ui/translations/zh.js';
import { formatTargetSizeFailures, targetSizeFailures } from 'test-utils/target-size';
import '@heliumui/tokens/all.css';
import '@heliumui/ui/styles/global.css';
import './preview.css';

setCustomElementsManifest(manifest);

/** The shipped translation packs (TDD §17) and the pseudo-locale, for the Locale toolbar. */
const PACKS = [de, fr, es, it, nl, pt, ja, zh, ar, he];
registerTranslation(...PACKS, createPseudoTranslation());

const THEMES = ['light', 'dark', 'high-contrast'] as const;
const DENSITIES = ['compact', 'comfortable', 'spacious'] as const;

/**
 * CI sweeps themes by running the storybook project once per theme (TDD §21):
 * `STORYBOOK_THEME=dark vitest run --project=storybook`. Unset, stories start in light.
 */
const envTheme = import.meta.env.STORYBOOK_THEME as string | undefined;
const initialTheme = (THEMES as readonly string[]).includes(envTheme ?? '') ? envTheme! : 'light';

const withGlobals: Decorator = (story, { globals }) => {
  const root = document.documentElement;
  root.dataset.uiTheme = globals.theme;
  root.dataset.uiDensity = globals.density;
  root.dir = globals.dir;
  root.lang = globals.locale === 'pseudo' ? 'en-XA' : globals.locale;
  return story();
};

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/**
 * Target size (WCAG 2.5.8, TDD §12): after each story (and its play function), in compact
 * density, every visible enabled target is at least 24 × 24 px or meets the spacing exception.
 * Only in Vitest runs (`VITEST_STORYBOOK` is set), and only in the light run of the theme sweep:
 * colour themes do not change sizes. Storybook's own UI is left out, as for axe.
 */
const checkTargetSize = async (density: string) => {
  if (import.meta.env.VITEST_STORYBOOK === undefined || initialTheme !== 'light') return;
  const root = document.documentElement;
  root.dataset.uiDensity = 'compact';
  try {
    await frame();
    await frame();
    const failures = targetSizeFailures(document.body, {
      exclude: '.sb-wrapper, #storybook-docs, #storybook-highlights-root',
    });
    if (failures.length) {
      throw new Error(
        `Target size (WCAG 2.5.8): ${failures.length} target(s) under 24 × 24 px fail the spacing exception in compact density:\n${formatTargetSizeFailures(failures)}`,
      );
    }
  } finally {
    root.dataset.uiDensity = density;
  }
};

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Colour theme (data-ui-theme)',
      toolbar: { title: 'Theme', icon: 'paintbrush', items: [...THEMES], dynamicTitle: true },
    },
    density: {
      description: 'Density (data-ui-density)',
      toolbar: { title: 'Density', icon: 'component', items: [...DENSITIES], dynamicTitle: true },
    },
    dir: {
      description: 'Text direction',
      toolbar: { title: 'Direction', icon: 'transfer', items: ['ltr', 'rtl'], dynamicTitle: true },
    },
    locale: {
      description: 'Locale (lang); pseudo is en-XA',
      toolbar: {
        title: 'Locale',
        icon: 'globe',
        items: ['en', ...PACKS.map((t) => t.$code), 'pseudo'],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: initialTheme, density: 'comfortable', dir: 'ltr', locale: 'en' },
  decorators: [withGlobals],
  afterEach: ({ globals }) => checkTargetSize(globals.density as string),
  parameters: {
    a11y: { test: 'error' },
    controls: { expanded: true },
    options: {
      storySort: { order: ['Introduction', 'Foundations', '*'] },
    },
  },
  tags: ['autodocs'],
};

export default preview;
