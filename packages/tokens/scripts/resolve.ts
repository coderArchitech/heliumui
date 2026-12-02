/**
 * Loads the DTCG sources with Style Dictionary and returns every token resolved per theme
 * and per density. Build formats, the contrast check and the tests all read this model,
 * so they agree on values by construction.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import StyleDictionary from 'style-dictionary';
import type { TransformedToken } from 'style-dictionary/types';

import { cssVarName } from './values.ts';

export const THEMES = ['light', 'dark', 'high-contrast'] as const;
export const DENSITIES = ['compact', 'comfortable', 'spacious'] as const;
export type Theme = (typeof THEMES)[number];
export type Density = (typeof DENSITIES)[number];
export const DEFAULT_THEME: Theme = 'light';
export const DEFAULT_DENSITY: Density = 'comfortable';
/** `color-scheme` per theme. High contrast is a light theme with stronger pairs. */
export const COLOR_SCHEME: Record<Theme, 'light' | 'dark'> = {
  light: 'light',
  dark: 'dark',
  'high-contrast': 'light',
};

export type Tier = 'primitive' | 'semantic' | 'theme' | 'density';

export interface Token {
  /** Dot path, e.g. `color.action.primary.bg`. */
  path: string;
  /** Custom property, e.g. `--ui-color-action-primary-bg`. */
  name: string;
  type: string;
  tier: Tier;
  description?: string;
  /** Authored value (may contain `{references}`). */
  original: unknown;
  /** Value with references resolved. */
  value: unknown;
}

export interface TokenModel {
  /** Primitive tokens and theme-independent semantic tokens (`semantic/base.json`). */
  base: Token[];
  /** Tokens from `semantic/<theme>.json`, resolved against that theme. */
  themes: Record<Theme, Token[]>;
  /** Tokens from `density/<density>.json`. */
  densities: Record<Density, Token[]>;
}

const SRC = fileURLToPath(new URL('../src/', import.meta.url)).replaceAll('\\', '/');

const tierOf = (filePath: string): Tier | undefined => {
  // Style Dictionary may prefix Windows paths with `//?/`, so match from the last `/src/`.
  const posix = filePath.replaceAll('\\', '/');
  const rel = posix.slice(posix.lastIndexOf('/src/') + '/src/'.length);
  if (rel.startsWith('primitive/')) return 'primitive';
  if (rel === 'semantic/base.json') return 'semantic';
  if (rel.startsWith('semantic/')) return 'theme';
  if (rel.startsWith('density/')) return 'density';
  return undefined;
};

async function load(files: string[]): Promise<TransformedToken[]> {
  const sd = new StyleDictionary({
    source: files.map((f) => `${SRC}${f}`),
    usesDtcg: true,
    log: { verbosity: 'silent', warnings: 'error' },
    platforms: { model: {} },
  });
  const { allTokens } = await sd.getPlatformTokens('model');
  return allTokens;
}

function toToken(t: TransformedToken): Token | undefined {
  const tier = tierOf(t.filePath);
  if (!tier) return undefined;
  if (!t.$type) throw new Error(`Token ${t.path.join('.')} has no $type.`);
  return {
    path: t.path.join('.'),
    name: cssVarName(t.path),
    type: t.$type,
    tier,
    ...(t.$description ? { description: t.$description } : {}),
    original: t.original.$value,
    value: t.$value,
  };
}

const BASE = [
  'primitive/color.json',
  'primitive/space.json',
  'primitive/radius.json',
  'primitive/font.json',
  'primitive/motion.json',
  'primitive/elevation.json',
  'semantic/base.json',
];

export async function loadModel(): Promise<TokenModel> {
  const themes = {} as TokenModel['themes'];
  let base: Token[] = [];
  for (const theme of THEMES) {
    const tokens = (await load([...BASE, `semantic/${theme}.json`]))
      .map(toToken)
      .filter((t) => t !== undefined);
    themes[theme] = tokens.filter((t) => t.tier === 'theme');
    if (theme === DEFAULT_THEME) base = tokens.filter((t) => t.tier !== 'theme');
  }
  const densities = {} as TokenModel['densities'];
  for (const density of DENSITIES) {
    const tokens = (await load([...BASE, `density/${density}.json`]))
      .map(toToken)
      .filter((t) => t !== undefined);
    densities[density] = tokens.filter((t) => t.tier === 'density');
  }
  assertSameNames(themes, 'theme');
  assertSameNames(densities, 'density');
  return { base, themes, densities };
}

/** Every theme (and every density) must define exactly the same tokens. */
function assertSameNames(groups: Record<string, Token[]>, label: string): void {
  const [first, ...rest] = Object.entries(groups);
  const expected = first![1]
    .map((t) => t.path)
    .sort()
    .join('\n');
  for (const [name, tokens] of rest) {
    if (
      tokens
        .map((t) => t.path)
        .sort()
        .join('\n') !== expected
    ) {
      throw new Error(`The ${name} ${label} does not define the same tokens as ${first![0]}.`);
    }
  }
}

export interface PairsFile {
  thresholds: Record<string, { text: number; ui: number }>;
  pairs: { kind: 'text' | 'ui'; fg: string; bg: string[] }[];
}

export const readPairs = (): PairsFile =>
  JSON.parse(readFileSync(`${SRC}pairs.json`, 'utf8')) as PairsFile;
