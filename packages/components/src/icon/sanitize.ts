/**
 * SVG parsing and sanitising for `ui-icon` (TDD §16, §26).
 *
 * Every icon string, registered or fetched, goes through {@link parseIcon} once and is cached
 * as a sanitised `<svg>` node that instances clone. No markup ever reaches a live document:
 *
 * 1. The string is parsed by `DOMParser` as `image/svg+xml`. That document is inert (no
 *    browsing context, so no scripts run and nothing loads). Under Trusted Types the string
 *    passes through the `heliumui-icons` policy first; the policy is private to this module
 *    and its output only ever reaches this inert parser.
 * 2. The tree is filtered against an allowlist of SVG elements and presentation attributes.
 *    Anything else is removed: `script`, `style`, `foreignObject`, `use`, `image`, `a`,
 *    every `on*` handler, `href`, `style`, and `url()` values that are not a local `#id`.
 * 3. The cleaned element is adopted into the page with `importNode` and rendered as a node,
 *    never as HTML text.
 *
 * @module
 */

/** Name of the Trusted Types policy the icon parser uses (TDD §26). Add it to your CSP. */
export const ICON_POLICY = 'heliumui-icons';

const SVG_NS = 'http://www.w3.org/2000/svg';

const ELEMENTS = new Set(
  'svg g path circle rect line polyline polygon ellipse defs clipPath title'.split(' '),
);

const ATTRIBUTES = new Set(
  (
    'xmlns viewBox width height data-flip id transform d points x y x1 y1 x2 y2 cx cy r rx ry ' +
    'fill fill-rule fill-opacity stroke stroke-width stroke-linecap stroke-linejoin ' +
    'stroke-miterlimit stroke-dasharray stroke-dashoffset stroke-opacity opacity clip-path ' +
    'clip-rule clipPathUnits vector-effect'
  ).split(' '),
);

/** `url()` is allowed only as a reference to an element in the same icon. */
const URL = /url\s*\(/i;
const LOCAL_URL = /^url\(#[\w-]+\)$/;

interface Policy {
  createHTML(input: string): unknown;
}
interface TrustedTypes {
  createPolicy(name: string, rules: { createHTML(input: string): string }): Policy;
}

let policy: Policy | null | undefined;

/** The string as the parser needs it: TrustedHTML where Trusted Types exist. */
function trusted(source: string): string {
  if (policy === undefined) {
    const tt = (globalThis as { trustedTypes?: TrustedTypes }).trustedTypes;
    try {
      policy = tt ? tt.createPolicy(ICON_POLICY, { createHTML: (input) => input }) : null;
    } catch {
      // The CSP does not allow the policy (or a second copy of the library created it). The
      // parse below then fails under enforcement and the icon renders nothing.
      policy = null;
    }
  }
  return (policy ? policy.createHTML(source) : source) as string;
}

/** Removes every attribute and child that is not on the allowlist, recursively. */
function clean(el: Element): void {
  for (const { name, value } of [...el.attributes])
    if (!ATTRIBUTES.has(name) || (URL.test(value) && !LOCAL_URL.test(value.trim())))
      el.removeAttribute(name);
  for (const child of [...el.childNodes]) {
    if (
      child.nodeType === 1 &&
      (child as Element).namespaceURI === SVG_NS &&
      ELEMENTS.has((child as Element).localName)
    )
      clean(child as Element);
    else if (!(child.nodeType === 3 && el.localName === 'title')) child.remove();
  }
}

/**
 * Parses and sanitises an SVG string. Returns a fresh `<svg>` element owned by the current
 * document, or `null` when the string is not a well-formed SVG document or there is no DOM.
 */
export function parseIcon(source: string): SVGSVGElement | null {
  if (typeof DOMParser === 'undefined') return null;
  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(trusted(source), 'image/svg+xml');
  } catch {
    return null; // Trusted Types enforced without our policy.
  }
  const root = doc.documentElement;
  if (
    root.namespaceURI !== SVG_NS ||
    root.localName !== 'svg' ||
    doc.getElementsByTagName('parsererror').length
  )
    return null;
  clean(root);
  root.setAttribute('aria-hidden', 'true');
  return document.importNode(root as unknown as SVGSVGElement, true);
}
