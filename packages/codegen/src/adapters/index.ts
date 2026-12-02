/**
 * Framework adapter generators (TDD §15). Each adapter package runs
 * `heliumui-codegen --adapter <framework>`, which reads the components package's
 * `custom-elements.json` and writes the adapter's generated sources.
 *
 * @module
 */
import { angularAdapter } from './angular.ts';
import { reactAdapter } from './react.ts';
import type { AdapterContext, AdapterFile } from './shared.ts';
import { vueAdapter } from './vue.ts';

export const ADAPTERS = {
  react: reactAdapter,
  angular: angularAdapter,
  vue: vueAdapter,
} as const satisfies Record<string, (ctx: AdapterContext) => AdapterFile[]>;

export type Framework = keyof typeof ADAPTERS;

export { accessorFamilies, angularAdapter, angularComponentName, angularProxy } from './angular.ts';
export type { AccessorFamily } from './angular.ts';
export { reactAdapter, reactModule, reactWrapper } from './react.ts';
export { vueAdapter, vueWrapper, vueWrapperName } from './vue.ts';
export * from './shared.ts';
