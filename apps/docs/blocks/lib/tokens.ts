/**
 * `tokens.docs.json` helpers for `<TokenTable>` (TDD §6, §22). Pure functions.
 *
 * @module
 */

export interface TokenDoc {
  path: string;
  name: string;
  type: string;
  value: string;
  tier: 'primitive' | 'semantic' | 'theme' | 'density' | string;
  description?: string;
  /** Per theme (`light`, `dark`, `high-contrast`) or per density. */
  values?: Record<string, string>;
  /** sRGB hex per theme, or `default` for theme-independent colours. */
  hex?: Record<string, string>;
  references?: Record<string, string>;
}

export interface ContrastResult {
  theme: string;
  kind: string;
  fg: string;
  bg: string;
  min: number;
  ratio: number;
  pass: boolean;
}

export interface TokensDocs {
  themes: string[];
  densities: string[];
  tokens: TokenDoc[];
  contrast: ContrastResult[];
}

export interface TokenFilter {
  /** Dot-path prefix, for example `color.text` (matches `color.text.default`, not `color.textual`). */
  prefix?: string;
  tier?: string;
  type?: string;
}

export function filterTokens(docs: TokensDocs, filter: TokenFilter = {}): TokenDoc[] {
  return docs.tokens.filter(
    (t) =>
      (!filter.prefix || t.path === filter.prefix || t.path.startsWith(`${filter.prefix}.`)) &&
      (!filter.tier || t.tier === filter.tier) &&
      (!filter.type || t.type === filter.type),
  );
}

/** Contrast results where the token is the foreground, grouped by theme in `docs.themes` order. */
export function contrastFor(docs: TokensDocs, path: string): ContrastResult[] {
  const order = (theme: string) => docs.themes.indexOf(theme);
  return docs.contrast
    .filter((c) => c.fg === path)
    .sort((a, b) => order(a.theme) - order(b.theme) || a.bg.localeCompare(b.bg));
}

/** Columns for a group of tokens: one per theme, one per density, or a single value column. */
export function modesOf(docs: TokensDocs, tokens: TokenDoc[]): string[] {
  const keys = new Set(tokens.flatMap((t) => Object.keys(t.values ?? {})));
  if (docs.themes.some((t) => keys.has(t))) return docs.themes;
  if (docs.densities.some((d) => keys.has(d))) return docs.densities;
  return [];
}

/** The value shown for one mode (or the token's own value when it has no modes). */
export function valueIn(token: TokenDoc, mode?: string): string {
  return (mode && token.values?.[mode]) || token.value;
}

/** Hex for a colour swatch in one mode, if the build computed one. */
export function hexIn(token: TokenDoc, mode?: string): string | undefined {
  return (mode && token.hex?.[mode]) || token.hex?.default;
}

export interface ContrastSummary {
  theme: string;
  /** The lowest ratio against any checked background. */
  worst: ContrastResult;
  pairs: number;
  pass: boolean;
}

/** Per theme: the lowest-margin pair and whether every pair passes. */
export function contrastSummary(docs: TokensDocs, path: string): ContrastSummary[] {
  const out: ContrastSummary[] = [];
  for (const theme of docs.themes) {
    const results = docs.contrast.filter((c) => c.fg === path && c.theme === theme);
    if (results.length === 0) continue;
    const worst = results.reduce((a, b) => (b.ratio / b.min < a.ratio / a.min ? b : a));
    out.push({ theme, worst, pairs: results.length, pass: results.every((r) => r.pass) });
  }
  return out;
}
