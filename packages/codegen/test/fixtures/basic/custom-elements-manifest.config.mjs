// Same shape as packages/components/custom-elements-manifest.config.mjs.
import { heliumuiTagsPlugin, typeParserPlugin } from '../../../src/index.ts';

export default {
  globs: ['src/**/*.ts'],
  exclude: ['src/**/*.test.ts', 'src/**/*.stories.ts', 'src/**/*.styles.ts'],
  litelement: true,
  outdir: '.',
  plugins: [typeParserPlugin(), heliumuiTagsPlugin()],
};
