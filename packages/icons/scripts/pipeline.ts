/**
 * Icon pipeline (TDD §16): source SVG → validate → SVGO → validate again → module text.
 * Pure functions over strings; `build.ts` and `check.ts` do the file I/O.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { optimize, type Config } from 'svgo';

import { validateSvg, type Issue } from './validate.ts';

export const CATEGORIES = [
  'navigation',
  'actions',
  'status',
  'files',
  'people',
  'communication',
  'time',
  'security',
] as const;
export type Category = (typeof CATEGORIES)[number];

/** One entry of `src/metadata.json`. */
export interface IconMeta {
  category: Category;
  keywords: string[];
  /** Directional icon: carries `data-flip` and mirrors in RTL (TDD §9, §16). */
  flip?: boolean;
}

/** One entry of `dist/icons.json`. */
export interface IconEntry {
  name: string;
  /** Named export from `@heliumui/icons`. */
  export: string;
  category: Category;
  keywords: string[];
  flip: boolean;
  /** Module subpath, e.g. `@heliumui/icons/chevron-down`. */
  module: string;
  /** Plain SVG file subpath, for the CDN resolver and <img>. */
  svg: string;
  bytes: number;
}

export const NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const KEYWORD = /^[a-z0-9][a-z0-9 -]*$/;

/** Names that would collide with package files or are not valid as export names. */
const RESERVED = new Set([
  'index',
  'icons',
  'svg',
  'package',
  // JavaScript reserved words (an icon called `delete` could not be a named export).
  ...'await break case catch class const continue debugger default delete do else enum export extends false finally for function if implements import in instanceof interface let new null package private protected public return static super switch this throw true try typeof var void while with yield'.split(
    ' ',
  ),
]);

export const toExportName = (name: string) =>
  name.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());

export function checkName(name: string): string[] {
  const errors: string[] = [];
  if (!NAME.test(name)) errors.push(`"${name}" is not kebab-case (a-z, 0-9, single hyphens)`);
  if (RESERVED.has(name) || RESERVED.has(toExportName(name)))
    errors.push(`"${name}" is reserved (package file or JavaScript keyword)`);
  return errors;
}

export function checkMeta(name: string, meta: unknown): string[] {
  const errors: string[] = [];
  if (typeof meta !== 'object' || meta === null) return [`${name}: metadata must be an object`];
  const m = meta as Record<string, unknown>;
  for (const key of Object.keys(m))
    if (!['category', 'keywords', 'flip'].includes(key))
      errors.push(`${name}: unknown key "${key}"`);
  if (!CATEGORIES.includes(m.category as Category))
    errors.push(`${name}: category must be one of ${CATEGORIES.join(', ')}`);
  if (
    !Array.isArray(m.keywords) ||
    m.keywords.length === 0 ||
    !m.keywords.every((k) => typeof k === 'string' && KEYWORD.test(k))
  )
    errors.push(`${name}: keywords must be a non-empty list of lowercase words`);
  else if (new Set(m.keywords).size !== m.keywords.length)
    errors.push(`${name}: duplicate keywords`);
  if (m.flip !== undefined && typeof m.flip !== 'boolean')
    errors.push(`${name}: flip must be a boolean`);
  return errors;
}

/** SVGO config (TDD §16 step 2). */
export function svgoConfig(meta: Pick<IconMeta, 'flip'>): Config {
  return {
    multipass: true,
    plugins: [
      'preset-default',
      // Size comes from font-size in ui-icon; the viewBox carries the aspect ratio.
      'removeDimensions',
      // ui-icon names the icon with `label`; a baked-in title would fight it.
      'removeTitle',
      // Any literal colour becomes currentColor, so icons follow the text colour.
      { name: 'convertColors', params: { currentColor: true } },
      'sortAttrs',
      {
        name: 'heliumui-flip',
        fn: () => ({
          element: {
            enter: (node, parent) => {
              if (node.name === 'svg' && parent.type === 'root' && meta.flip)
                node.attributes['data-flip'] = '';
            },
          },
        }),
      },
    ],
  };
}

export interface BuiltIcon {
  svg: string;
  issues: Issue[];
}

/**
 * Validates the source, optimises it and validates the result. `svg` is empty when the
 * source has issues; output issues are returned alongside the string so callers can refuse
 * to write it.
 */
export function buildIcon(source: string, meta: Pick<IconMeta, 'flip'>): BuiltIcon {
  const sourceIssues = validateSvg(source, 'source');
  if (sourceIssues.length) return { svg: '', issues: sourceIssues };
  const svg = optimize(source, svgoConfig(meta)).data;
  return { svg, issues: validateSvg(svg, 'output') };
}

/** `export default '…'` with the string quoted by JSON, so no character can end it early. */
export const moduleSource = (svg: string) => `export default ${JSON.stringify(svg)};\n`;
export const MODULE_TYPES = 'declare const svg: string;\nexport default svg;\n';

export interface SourceSet {
  names: string[];
  sources: Map<string, string>;
  metadata: Record<string, unknown>;
}

export function readSources(dir: string, metadataFile: string): SourceSet {
  const files = readdirSync(dir).filter((f) => f.endsWith('.svg'));
  const names = files.map((f) => basename(f, '.svg')).sort();
  const sources = new Map(names.map((n) => [n, readFileSync(join(dir, `${n}.svg`), 'utf8')]));
  const metadata = JSON.parse(readFileSync(metadataFile, 'utf8')) as Record<string, unknown>;
  return { names, sources, metadata };
}

export interface Result {
  icons: { name: string; meta: IconMeta; svg: string }[];
  /** Messages, already formatted, grouped by file. Empty when every icon passed. */
  errors: string[];
}

/** Runs every check and the optimiser over a source set. Writes nothing. */
export function run({ names, sources, metadata }: SourceSet): Result {
  const errors: string[] = [];
  const icons: Result['icons'] = [];
  for (const name of Object.keys(metadata))
    if (!sources.has(name)) errors.push(`metadata.json: "${name}" has no src/svg/${name}.svg`);
  const exports = new Map<string, string>();
  for (const name of names) {
    const file = `src/svg/${name}.svg`;
    const fileErrors = checkName(name);
    const exportName = toExportName(name);
    const clash = exports.get(exportName);
    if (clash) fileErrors.push(`export name "${exportName}" clashes with "${clash}"`);
    exports.set(exportName, name);
    const meta = metadata[name];
    if (meta === undefined) fileErrors.push(`no entry in src/metadata.json`);
    else fileErrors.push(...checkMeta(name, meta).map((e) => e.slice(name.length + 2)));
    if (fileErrors.length) {
      errors.push(...fileErrors.map((e) => `${file}: ${e}`));
      continue;
    }
    const built = buildIcon(sources.get(name)!, meta as IconMeta);
    if (built.issues.length) {
      errors.push(
        ...built.issues.map(
          (i) =>
            `${file}${built.svg ? ' (optimised)' : ''}: [${i.code}] ${i.message}${i.at ? ` (at ${i.at})` : ''}`,
        ),
      );
      continue;
    }
    icons.push({ name, meta: meta as IconMeta, svg: built.svg });
  }
  return { icons, errors };
}

export function iconEntry(name: string, meta: IconMeta, svg: string): IconEntry {
  return {
    name,
    export: toExportName(name),
    category: meta.category,
    keywords: meta.keywords,
    flip: meta.flip ?? false,
    module: `@heliumui/icons/${name}`,
    svg: `@heliumui/icons/svg/${name}.svg`,
    bytes: Buffer.byteLength(svg, 'utf8'),
  };
}
