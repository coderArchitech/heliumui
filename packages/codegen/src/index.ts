/**
 * Codegen for `@heliumui/ui` (TDD §14): analyzer plugins, the JSDoc completeness check and the
 * generators that read `custom-elements.json`.
 *
 * @module
 */
export { typeParserPlugin } from '@wc-toolkit/type-parser';
export { heliumuiTagsPlugin } from './heliumui-tags-plugin.ts';
export type { HeliumTagsOptions } from './heliumui-tags-plugin.ts';
export {
  analyze,
  inheritThroughLocalClasses,
  listSourceFiles,
  normalizePaths,
  stableTypeText,
} from './analyze.ts';
export type { AnalyzerConfig } from './analyze.ts';
export * from './types.ts';
export { checkCompleteness, elementsOf, formatProblems } from './completeness.ts';
export type { CompletenessOptions, Problem } from './completeness.ts';
export { componentsOf, distStem, entryPointsOf } from './components.ts';
export * from './generators.ts';
export { CONFIG_FILE, findWorkspaceRoot, loadConfig, run, runAdapter } from './run.ts';
export type { AdapterRunOptions, CodegenConfig, RunOptions, RunResult } from './run.ts';
export * from './adapters/index.ts';
