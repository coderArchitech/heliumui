/**
 * Colour maths shared by the token build, the contrast check and the runtime brand themes
 * (TDD §6). OKLCH ⇄ sRGB uses Björn Ottosson's OKLab matrices; contrast is WCAG 2.x.
 * No DOM access, so it is safe to import on the server.
 */

/** sRGB channels in 0–1 (gamma encoded) plus alpha in 0–1. */
export interface Rgb {
  r: number;
  g: number;
  b: number;
  alpha: number;
}

/** OKLCH: lightness 0–1, chroma ≥ 0, hue in degrees, alpha 0–1. */
export interface Oklch {
  l: number;
  c: number;
  h: number;
  alpha: number;
}

const cbrt = Math.cbrt;
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const round = (n: number, digits: number) => +n.toFixed(digits);

/** OKLCH to linear sRGB; channels may fall outside 0–1 when the colour is out of gamut. */
function oklchToLinear({ l, c, h }: Oklch): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

/** Converts OKLCH to sRGB. Out-of-gamut channels are clipped to 0–1. */
export function oklchToRgb(color: Oklch): Rgb {
  const [r, g, b] = oklchToLinear(color).map((v) => Math.min(1, Math.max(0, toGamma(v))));
  return { r: r!, g: g!, b: b!, alpha: color.alpha };
}

/** Converts sRGB to OKLCH. Achromatic colours get hue 0. */
export function rgbToOklch({ r, g, b, alpha }: Rgb): Oklch {
  const [lr, lg, lb] = [r, g, b].map(toLinear) as [number, number, number];
  const l_ = cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m_ = cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s_ = cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const c = Math.hypot(A, B);
  const h = c < 1e-4 ? 0 : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
  return { l: L, c, h, alpha };
}

/** True when the OKLCH colour is inside the sRGB gamut (with a small tolerance). */
export function inGamut(color: Oklch, tolerance = 1e-4): boolean {
  return oklchToLinear(color).every((v) => v >= -tolerance && v <= 1 + tolerance);
}

/** The largest chroma at this lightness and hue that stays inside sRGB (binary search). */
export function maxChroma(l: number, h: number): number {
  let lo = 0;
  let hi = 0.4;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut({ l, c: mid, h, alpha: 1 }, 0)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * Parses `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa` and `oklch(L C H)` / `oklch(L C H / A)`
 * (L as a number or percentage, A as a number or percentage). Throws on anything else.
 */
export function parseColor(input: string): Oklch {
  const value = input.trim().toLowerCase();
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(value)?.[1];
  if (hex) {
    const full = hex.length <= 4 ? [...hex].map((ch) => ch + ch).join('') : hex;
    const [r, g, b, a = 255] = full.match(/../g)!.map((pair) => parseInt(pair, 16));
    return rgbToOklch({ r: r! / 255, g: g! / 255, b: b! / 255, alpha: a / 255 });
  }
  const m =
    /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/.exec(
      value,
    );
  if (m) {
    const alpha = m[5] === undefined ? 1 : +m[5] / (m[6] ? 100 : 1);
    return { l: +m[1]! / (m[2] ? 100 : 1), c: +m[3]!, h: +m[4]!, alpha };
  }
  throw new Error(`Unsupported colour "${input}". Use #rrggbb or oklch(L C H).`);
}

/** Formats OKLCH as a CSS `oklch()` string, rounded so the output stays stable. */
export function formatOklch({ l, c, h, alpha }: Oklch): string {
  const body = `${round(l, 3)} ${round(c, 3)} ${round(h, 1)}`;
  return alpha < 1 ? `oklch(${body} / ${round(alpha, 3)})` : `oklch(${body})`;
}

/** Formats sRGB as `#rrggbb` (alpha is dropped). */
export function formatHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b]
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/**
 * WCAG 2 relative luminance. Channels are first quantised to 8 bits, because that is what
 * the screen shows, so a ratio never passes only thanks to sub-pixel precision.
 */
export function relativeLuminance({ r, g, b }: Rgb): number {
  const q = (v: number) => toLinear(Math.round(v * 255) / 255);
  return 0.2126 * q(r) + 0.7152 * q(g) + 0.0722 * q(b);
}

/** Composites a translucent foreground over an opaque background (straight alpha). */
export function composite(fg: Rgb, bg: Rgb): Rgb {
  const mix = (f: number, b: number) => f * fg.alpha + b * (1 - fg.alpha);
  return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b), alpha: 1 };
}

/** WCAG 2 contrast ratio (1–21) of a foreground on a background. Accepts colour strings. */
export function contrastRatio(foreground: string | Oklch, background: string | Oklch): number {
  const toRgb = (v: string | Oklch) => oklchToRgb(typeof v === 'string' ? parseColor(v) : v);
  const bg = toRgb(background);
  if (bg.alpha < 1) throw new Error('The background of a contrast pair must be opaque.');
  const fg = toRgb(foreground);
  const a = relativeLuminance(fg.alpha < 1 ? composite(fg, bg) : fg);
  const b = relativeLuminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
