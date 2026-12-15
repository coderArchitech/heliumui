// Storybook 10 configuration for the docs site (TDD §22).
import type { StorybookConfig } from '@storybook/web-components-vite';
import remarkGfm from 'remark-gfm';
import type { Plugin } from 'vite';

/**
 * Stories import a component's source `define.ts` for its side effect (registering the tag).
 * `@heliumui/ui` declares only `dist/*\/define.js` as side-effectful, so a production build
 * would drop the source import and the element would never be defined. Mark it explicitly.
 */
const defineSideEffects: Plugin = {
  name: 'heliumui:define-side-effects',
  transform(code, id) {
    if (/[\\/]packages[\\/]components[\\/]src[\\/][^\\/]+[\\/]define\.ts$/.test(id)) {
      return { code, map: null, moduleSideEffects: true };
    }
    return undefined;
  },
};

const config: StorybookConfig = {
  framework: '@storybook/web-components-vite',
  stories: [
    '../docs/**/*.mdx',
    '../stories/**/*.stories.ts',
    '../../../packages/components/src/**/*.stories.ts',
  ],
  addons: [
    // MDX 3 has no GitHub-flavoured Markdown, so pipe tables in the docs pages would render as
    // text without remark-gfm.
    {
      name: '@storybook/addon-docs',
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
    '@storybook/addon-a11y',
    '@storybook/addon-vitest',
  ],
  staticDirs: ['../public'],
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  // Storybook's own manager and docs chunks are large by design; this is not shipped code.
  viteFinal: (vite) => ({
    ...vite,
    plugins: [...(vite.plugins ?? []), defineSideEffects],
    build: { ...vite.build, chunkSizeWarningLimit: 1500 },
  }),
};

export default config;
