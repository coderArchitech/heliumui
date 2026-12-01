// Types for the analyzer modules imported by deep path. The package ships types for its root
// entry only (`create`, `ts`).
declare module '@custom-elements-manifest/analyzer/src/utils/index.js' {
  export function resolveModuleOrPackageSpecifier(
    moduleDoc: unknown,
    context: unknown,
    name: string,
  ): { module?: string; package?: string };
}

declare module '@custom-elements-manifest/analyzer/src/features/framework-plugins/lit/lit.js' {
  import type { Plugin } from '@custom-elements-manifest/analyzer';
  export function litPlugin(): Plugin[];
}

declare module '@custom-elements-manifest/analyzer/index.js' {
  import type { Plugin } from '@custom-elements-manifest/analyzer';
  import type { Package } from 'custom-elements-manifest/schema.js';
  import type * as TS from 'typescript';
  /** The analyzer's own TypeScript (5.4). Source files must come from it, not the workspace's. */
  export const ts: typeof TS;
  export function create(options: {
    modules: TS.SourceFile[];
    plugins?: Plugin[];
    context?: Record<string, unknown>;
  }): Package;
}
