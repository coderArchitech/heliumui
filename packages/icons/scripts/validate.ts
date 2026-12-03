/**
 * Icon safety validator (TDD §16 step 4, §26). Every source SVG is checked before SVGO runs,
 * and every optimised SVG is checked again before it is written to dist/.
 *
 * The check is an allowlist, not a blocklist: an element, attribute or value that is not
 * listed below is an error. Specific codes (`script`, `event-handler`, `external-reference`,
 * …) only make the message clearer; anything unknown fails as `forbidden-element` or
 * `forbidden-attribute` anyway.
 *
 * Names are compared exactly. `ui-icon` parses the shipped string with the HTML parser, which
 * lowercases tag and attribute names, so `<SCRIPT>` or `ONCLICK` would become live there. An
 * exact-match allowlist rejects every such spelling; the lowercased name is used only to pick
 * the message.
 */
import { optimize, type XastChild, type XastElement, type XastRoot } from 'svgo';

export type Mode = 'source' | 'output';

export interface Issue {
  code: IssueCode;
  message: string;
  /** Element path, e.g. `svg > g > path`. */
  at?: string;
}

export type IssueCode =
  | 'too-large'
  | 'parse-error'
  | 'doctype'
  | 'processing-instruction'
  | 'cdata'
  | 'comment'
  | 'text'
  | 'root'
  | 'script'
  | 'style'
  | 'foreign-object'
  | 'external-reference'
  | 'animation'
  | 'forbidden-element'
  | 'event-handler'
  | 'javascript-url'
  | 'url'
  | 'forbidden-attribute'
  | 'invalid-value'
  | 'view-box'
  | 'dimensions'
  | 'colour'
  | 'unsafe-output';

export const SVG_NS = 'http://www.w3.org/2000/svg';
/** Sources larger than this are rejected before parsing (a 24 px stroke icon is < 2 KB). */
export const MAX_SOURCE_BYTES = 16 * 1024;

/** TDD §26 element allowlist. `title` is allowed in sources only; the build removes it. */
const ELEMENTS = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'rect',
  'line',
  'polyline',
  'polygon',
  'ellipse',
  'defs',
  'clipPath',
  'title',
]);

/** Presentation attributes allowed on every element. */
const PRESENTATION = new Set([
  'id',
  'transform',
  'fill',
  'fill-rule',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-opacity',
  'opacity',
  'clip-path',
  'clip-rule',
  'vector-effect',
]);

/** Geometry attributes per element, on top of PRESENTATION. */
const GEOMETRY: Record<string, readonly string[]> = {
  svg: ['xmlns', 'viewBox', 'width', 'height', 'data-flip'],
  g: [],
  defs: [],
  title: [],
  clipPath: ['clipPathUnits'],
  path: ['d'],
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
  line: ['x1', 'y1', 'x2', 'y2'],
  polyline: ['points'],
  polygon: ['points'],
};

const NUMBER = /^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
const LENGTH = /^-?(?:\d+\.?\d*|\.\d+)(?:px|%)?$/;
const NUMBER_LIST = /^[\d\s,.eE+-]*$/;
const PATH_DATA = /^[MmZzLlHhVvCcSsQqTtAa\d\s,.eE+-]*$/;
const TRANSFORM =
  /^(?:\s*(?:matrix|translate|scale|rotate|skewX|skewY)\s*\([\d\s,.eE+-]*\)\s*,?)*\s*$/;
const ID = /^[A-Za-z][\w-]*$/;
const LOCAL_URL = /^url\(#[A-Za-z][\w-]*\)$/;
/**
 * Colour values a source may use. SVGO's `convertColors` turns every one of them into
 * `currentColor`; the output allows only `none` and `currentColor`.
 */
const SOURCE_COLOUR = /^(?:none|currentColor|#[\da-f]{3,8}|[a-z]+|rgba?\(\s*[\d.%\s,]+\))$/i;
/** Characters no allowlisted attribute needs; they are how markup, CSS or entity tricks start. */
const UNSAFE_CHARS = /[<>"'`&;{}\\]/;

const ENUMS: Record<string, readonly string[]> = {
  'fill-rule': ['nonzero', 'evenodd', 'inherit'],
  'clip-rule': ['nonzero', 'evenodd', 'inherit'],
  'stroke-linecap': ['butt', 'round', 'square', 'inherit'],
  'stroke-linejoin': ['miter', 'round', 'bevel', 'arcs', 'miter-clip', 'inherit'],
  'vector-effect': ['none', 'non-scaling-stroke'],
  clipPathUnits: ['userSpaceOnUse', 'objectBoundingBox'],
  'data-flip': [''],
};

function valueRule(name: string, mode: Mode): (v: string) => boolean {
  if (name in ENUMS) return (v) => ENUMS[name]!.includes(v);
  switch (name) {
    case 'xmlns':
      return (v) => v === SVG_NS;
    case 'id':
      return (v) => ID.test(v);
    case 'd':
      return (v) => PATH_DATA.test(v);
    case 'points':
    case 'viewBox':
    case 'stroke-dasharray':
      return (v) => NUMBER_LIST.test(v) || (name === 'stroke-dasharray' && v === 'none');
    case 'transform':
      return (v) => TRANSFORM.test(v);
    case 'clip-path':
      return (v) => LOCAL_URL.test(v) || v === 'none';
    case 'fill':
    case 'stroke':
      return mode === 'output'
        ? (v) => v === 'none' || v === 'currentColor'
        : (v) => SOURCE_COLOUR.test(v);
    case 'width':
    case 'height':
    case 'x':
    case 'y':
    case 'rx':
    case 'ry':
    case 'r':
    case 'cx':
    case 'cy':
    case 'x1':
    case 'x2':
    case 'y1':
    case 'y2':
    case 'stroke-width':
      return (v) => LENGTH.test(v);
    default:
      return (v) => NUMBER.test(v);
  }
}

/** Elements that get a clearer message than `forbidden-element`. Keys are lowercase. */
const NAMED_ELEMENTS: Record<string, IssueCode> = {
  script: 'script',
  style: 'style',
  foreignobject: 'foreign-object',
  use: 'external-reference',
  image: 'external-reference',
  feimage: 'external-reference',
  a: 'external-reference',
  iframe: 'external-reference',
  embed: 'external-reference',
  object: 'external-reference',
  animate: 'animation',
  animatemotion: 'animation',
  animatetransform: 'animation',
  set: 'animation',
  discard: 'animation',
};

function elementPath(stack: readonly XastElement[]): string {
  return stack.map((el) => el.name).join(' > ');
}

/**
 * Parses an SVG string with SVGO's own parser (sax, strict mode) and returns the tree.
 * Throws on malformed XML.
 */
export function parse(svg: string): XastRoot {
  let tree: XastRoot | undefined;
  optimize(svg, {
    plugins: [
      {
        name: 'heliumui-capture',
        fn: (root) => {
          tree = structuredClone(root);
          return null;
        },
      },
    ],
  });
  return tree!;
}

/** Checks on the raw text, before any parser runs: size and DTDs (entity expansion). */
function checkRaw(svg: string, mode: Mode): Issue[] {
  const issues: Issue[] = [];
  const bytes = Buffer.byteLength(svg, 'utf8');
  if (bytes > MAX_SOURCE_BYTES)
    issues.push({ code: 'too-large', message: `${bytes} bytes; the limit is ${MAX_SOURCE_BYTES}` });
  if (/<!DOCTYPE|<!ENTITY/i.test(svg))
    issues.push({
      code: 'doctype',
      message: 'DOCTYPE and ENTITY declarations are not allowed (entity expansion, XXE)',
    });
  if (mode === 'output') issues.push(...checkOutputText(svg));
  return issues;
}

/**
 * Last line of defence on the final string. The tree check already covers all of this; these
 * patterns catch anything a serialiser bug could reintroduce.
 */
const OUTPUT_PATTERNS: readonly [RegExp, string][] = [
  [/^<svg\s[^<>]*>(?:<[^!?][^<>]*>)*<\/svg>$/, 'must be a single <svg> element with no text'],
];
const OUTPUT_FORBIDDEN: readonly [RegExp, string][] = [
  [/<!|<\?/, 'markup declaration, comment, CDATA or processing instruction'],
  [/<\s*\/?\s*(?:script|style|foreignObject|iframe|use|image|a)\b/i, 'forbidden element'],
  [/\son[a-z]+\s*=/i, 'event handler attribute'],
  [/(?:java|vb)script\s*:|data\s*:/i, 'script or data URL'],
  [/\b(?:xlink:)?href\s*=|\ssrc\s*=/i, 'external reference'],
  [/\sstyle\s*=|@import|expression\s*\(/i, 'inline style'],
  [/url\(\s*(?!#)/i, 'url() that is not a local fragment'],
];

function checkOutputText(svg: string): Issue[] {
  const issues: Issue[] = [];
  for (const [re, what] of OUTPUT_PATTERNS)
    if (!re.test(svg)) issues.push({ code: 'unsafe-output', message: what });
  for (const [re, what] of OUTPUT_FORBIDDEN)
    if (re.test(svg)) issues.push({ code: 'unsafe-output', message: `contains ${what}` });
  return issues;
}

function checkAttributes(el: XastElement, stack: readonly XastElement[], mode: Mode): Issue[] {
  const issues: Issue[] = [];
  const at = elementPath(stack);
  const allowed = new Set([...PRESENTATION, ...(GEOMETRY[el.name] ?? [])]);
  if (mode === 'output' && el.name === 'svg') {
    allowed.delete('width');
    allowed.delete('height');
  }
  for (const [name, value] of Object.entries(el.attributes)) {
    const lower = name.toLowerCase();
    const local = lower.includes(':') ? lower.slice(lower.indexOf(':') + 1) : lower;
    const v = value.trim();
    if (/^on/.test(local)) {
      issues.push({ code: 'event-handler', message: `event handler attribute "${name}"`, at });
      continue;
    }
    if (local === 'href' || local === 'src' || lower.startsWith('xmlns:')) {
      issues.push({
        code: 'external-reference',
        message: `"${name}" can load or point at external content`,
        at,
      });
      continue;
    }
    if (local === 'style') {
      issues.push({ code: 'style', message: 'inline style attribute', at });
      continue;
    }
    if (/(?:java|vb)script\s*:/i.test(value)) {
      issues.push({ code: 'javascript-url', message: `script URL in "${name}"`, at });
      continue;
    }
    if (/url\s*\(/i.test(value) && !(name === 'clip-path' && LOCAL_URL.test(v))) {
      issues.push({
        code: 'url',
        message: `url() in "${name}"; only clip-path="url(#local-id)" is allowed`,
        at,
      });
      continue;
    }
    if (!allowed.has(name)) {
      if (mode === 'output' && el.name === 'svg' && (name === 'width' || name === 'height'))
        issues.push({ code: 'dimensions', message: `root "${name}" must be removed`, at });
      else issues.push({ code: 'forbidden-attribute', message: `attribute "${name}"`, at });
      continue;
    }
    if (UNSAFE_CHARS.test(value) || !valueRule(name, mode)(v)) {
      const code =
        (name === 'fill' || name === 'stroke') && mode === 'output' ? 'colour' : 'invalid-value';
      issues.push({ code, message: `${name}="${value}" is not allowed`, at });
    }
  }
  return issues;
}

function walk(
  children: readonly XastChild[],
  stack: XastElement[],
  mode: Mode,
  issues: Issue[],
): void {
  for (const node of children) {
    const at = elementPath(stack) || undefined;
    switch (node.type) {
      case 'doctype':
        issues.push({ code: 'doctype', message: 'DOCTYPE is not allowed', at });
        break;
      case 'instruction':
        // `<?xml version="1.0"?>` is harmless in a source file; SVGO removes it.
        if (mode === 'output' || node.name !== 'xml')
          issues.push({
            code: 'processing-instruction',
            message: `<?${node.name}?> is not allowed`,
            at,
          });
        break;
      case 'cdata':
        issues.push({ code: 'cdata', message: 'CDATA sections are not allowed', at });
        break;
      case 'comment':
        if (mode === 'output') issues.push({ code: 'comment', message: 'comment in output', at });
        break;
      case 'text': {
        const parent = stack.at(-1);
        if (node.value.trim() === '') break;
        // Text is allowed only as a plain-text <title> in a source file. `<title>` is an HTML
        // integration point, so markup characters in it could become live elements.
        if (mode === 'source' && parent?.name === 'title' && !/[<>&]/.test(node.value)) break;
        issues.push({ code: 'text', message: 'text content is not allowed here', at });
        break;
      }
      case 'element': {
        const path = [...stack, node];
        const named = NAMED_ELEMENTS[node.name.toLowerCase()];
        if (named) {
          issues.push({
            code: named,
            message: `<${node.name}> is not allowed`,
            at: elementPath(path),
          });
          break;
        }
        if (!ELEMENTS.has(node.name) || (mode === 'output' && node.name === 'title')) {
          issues.push({
            code: 'forbidden-element',
            message: `<${node.name}> is not allowed`,
            at: elementPath(path),
          });
          break;
        }
        if (node.name === 'svg' && stack.length > 0) {
          issues.push({ code: 'root', message: 'nested <svg>', at: elementPath(path) });
          break;
        }
        issues.push(...checkAttributes(node, path, mode));
        walk(node.children, path, mode, issues);
        break;
      }
    }
  }
}

function checkRoot(root: XastRoot, mode: Mode): Issue[] {
  const elements = root.children.filter((c): c is XastElement => c.type === 'element');
  if (elements.length !== 1 || elements[0]!.name !== 'svg')
    return [{ code: 'root', message: 'the document must have exactly one root <svg> element' }];
  const svg = elements[0]!;
  const issues: Issue[] = [];
  if (svg.attributes.xmlns !== SVG_NS)
    issues.push({ code: 'root', message: `root <svg> needs xmlns="${SVG_NS}"`, at: 'svg' });
  if (
    svg.attributes.viewBox
      ?.trim()
      .split(/[\s,]+/)
      .join(' ') !== '0 0 24 24'
  )
    issues.push({
      code: 'view-box',
      message: 'icons are drawn on a 24 px grid: viewBox="0 0 24 24"',
      at: 'svg',
    });
  if (mode === 'source') {
    for (const dim of ['width', 'height'] as const) {
      const v = svg.attributes[dim];
      if (v !== undefined && v !== '24' && v !== '24px')
        issues.push({
          code: 'dimensions',
          message: `${dim}="${v}"; use 24 or leave it out`,
          at: 'svg',
        });
    }
  }
  return issues;
}

/**
 * Validates an SVG string. Returns every problem found (empty when it is safe).
 *
 * - `source`: a file in `src/svg/`. Allows an XML declaration, comments, a plain-text `<title>`,
 *   `width`/`height` of 24 and any literal colour (the build converts colours to `currentColor`).
 * - `output`: the optimised string that ships. None of the above; `fill`/`stroke` are only
 *   `none` or `currentColor`; the raw string is also checked with patterns.
 */
export function validateSvg(svg: string, mode: Mode): Issue[] {
  const raw = checkRaw(svg, mode);
  // Never hand a DTD or an oversized file to the parser.
  if (raw.some((i) => i.code === 'doctype' || i.code === 'too-large')) return raw;
  let root: XastRoot;
  try {
    root = parse(svg);
  } catch (error) {
    return [...raw, { code: 'parse-error', message: (error as Error).message.split('\n')[0]! }];
  }
  const issues = [...raw, ...checkRoot(root, mode)];
  walk(root.children, [], mode, issues);
  return issues;
}
