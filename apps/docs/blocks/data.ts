/**
 * Data the doc blocks read at build time: the Custom Elements Manifest, the token docs and,
 * when CI or `build-storybook` wrote one, the size-limit report (`apps/docs/size-report.json`).
 *
 * @module
 */
import manifestJson from '@heliumui/ui/custom-elements.json';
import tokensJson from '@heliumui/tokens/tokens.docs.json';

import type { ManifestLike } from './lib/manifest.ts';
import type { SizeResult } from './lib/size.ts';
import type { TokensDocs } from './lib/tokens.ts';

export const manifest = manifestJson as ManifestLike;
export const tokensDocs = tokensJson as TokensDocs;

// An optional file: the glob is empty when it does not exist, so the build never fails on it.
const reports = import.meta.glob<SizeResult[]>('../size-report.json', {
  eager: true,
  import: 'default',
});
export const sizeReport: SizeResult[] = Object.values(reports)[0] ?? [];
