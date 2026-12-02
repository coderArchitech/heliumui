/**
 * Serialises DTCG token values (format 2025.10: colour, dimension and duration objects,
 * cubicBezier arrays, shadow and typography composites) to CSS. With `refs`, a value that
 * is a reference becomes `var(--ui-…)` so the cascade can re-theme it; without, the
 * resolved value is written.
 */
import { formatOklch, rgbToOklch, type Oklch } from '../src/color.ts';

export const PREFIX = 'ui';

const REF = /^\{([^}]+)\}$/;

/** `color.action.primary.bg` → `--ui-color-action-primary-bg`. */
export const cssVarName = (path: string | readonly string[]) =>
  `--${PREFIX}-${(typeof path === 'string' ? path.split('.') : path).join('-')}`;

/** Returns the referenced token path when the value is exactly one alias. */
export function aliasOf(value: unknown): string | undefined {
  return typeof value === 'string' ? REF.exec(value)?.[1] : undefined;
}

interface DtcgColor {
  colorSpace: string;
  components: (number | 'none')[];
  alpha?: number;
}

/** Converts a DTCG colour (`oklch` or `srgb` colour space) to OKLCH. */
export function dtcgToOklch(value: unknown): Oklch {
  const color = value as DtcgColor;
  const [a, b, c] = color.components.map((n) => (n === 'none' ? 0 : n)) as [number, number, number];
  const alpha = color.alpha ?? 1;
  if (color.colorSpace === 'oklch') return { l: a, c: b, h: c, alpha };
  if (color.colorSpace === 'srgb') return rgbToOklch({ r: a, g: b, b: c, alpha });
  throw new Error(`Unsupported colour space "${color.colorSpace}" (use oklch or srgb).`);
}

const dimension = (v: { value: number; unit: string }) =>
  v.value === 0 ? '0' : `${v.value}${v.unit}`;

const fontFamily = (v: string | string[]) =>
  (Array.isArray(v) ? v : [v]).map((f) => (/^[\w-]+$/.test(f) ? f : `'${f}'`)).join(', ');

/**
 * CSS text for a token value. `original` is the authored value (may hold references),
 * `resolved` the value with references replaced.
 */
export function cssValue(
  type: string,
  original: unknown,
  resolved: unknown,
  refs: boolean,
): string {
  const alias = aliasOf(original);
  if (refs && alias) return `var(${cssVarName(alias)})`;
  const part = (t: string, key: string) =>
    cssValue(
      t,
      (original as Record<string, unknown>)?.[key],
      (resolved as Record<string, unknown>)[key],
      refs,
    );

  switch (type) {
    case 'color':
      return formatOklch(dtcgToOklch(resolved));
    case 'dimension':
    case 'duration':
      return dimension(resolved as { value: number; unit: string });
    case 'number':
    case 'fontWeight':
      return String(resolved);
    case 'fontFamily':
      return fontFamily(resolved as string | string[]);
    case 'cubicBezier':
      return `cubic-bezier(${(resolved as number[]).join(', ')})`;
    case 'shadow': {
      const layers = Array.isArray(resolved) ? resolved : [resolved];
      const originals = Array.isArray(original) ? original : [original];
      return layers
        .map((layer, i) => {
          const o = originals[i] as Record<string, unknown> | undefined;
          const sub = (t: string, key: string) => cssValue(t, o?.[key], layer[key], refs);
          const inset = layer.inset ? 'inset ' : '';
          return `${inset}${sub('dimension', 'offsetX')} ${sub('dimension', 'offsetY')} ${sub('dimension', 'blur')} ${sub('dimension', 'spread')} ${sub('color', 'color')}`;
        })
        .join(', ');
    }
    case 'typography':
      return `${part('fontWeight', 'fontWeight')} ${part('dimension', 'fontSize')}/${part('number', 'lineHeight')} ${part('fontFamily', 'fontFamily')}`;
    default:
      throw new Error(`No CSS serialiser for token type "${type}".`);
  }
}
