/**
 * Framework adapter generators (TDD §15). Each adapter package runs
 * `heliumui-codegen --adapter <framework>`, which reads the components package's
 * `custom-elements.json` and writes the adapter's generated sources.
 *
 * @module
 */
import { reactAdapter } from './react.ts';
import type { AdapterContext, AdapterFile } from './shared.ts';

export const ADAPTERS = {
  react: reactAdapter,
} as const satisfies Record<string, (ctx: AdapterContext) => AdapterFile[]>;

export type Framework = keyof typeof ADAPTERS;

export { reactAdapter, reactModule, reactWrapper } from './react.ts';
export * from './shared.ts';
