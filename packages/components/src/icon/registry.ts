/**
 * Icon registry and resolver for `ui-icon` (TDD §16).
 *
 * ```ts
 * import { registerIcons, setIconResolver } from '@heliumui/ui/icon';
 * import { save, mail, chevronDown } from '@heliumui/icons';
 *
 * registerIcons({ save, mail, 'chevron-down': chevronDown });
 * setIconResolver((name) => fetch(`/icons/${name}.svg`).then((r) => r.text()));
 * ```
 *
 * Resolution order inside `ui-icon`: the registry, then the resolver. Every string is
 * sanitised before it renders (`sanitize.ts`), whichever way it arrived.
 *
 * @module
 */
import { parseIcon } from './sanitize.js';

/** Loads the SVG markup for an icon name that is not registered. */
export type IconResolver = (name: string) => Promise<string>;

const registry = new Map<string, string>();
/** Pending and settled resolver or `src` loads, by name (resolver) or URL (`src`). */
const loads = new Map<string, Promise<string | undefined>>();
/** Sanitised `<svg>` per source string, so each string is parsed once. */
const parsed = new Map<string, SVGSVGElement | null>();
let resolver: IconResolver | null = null;

/**
 * Connected `ui-icon` instances re-resolve when the registry or resolver changes.
 * @internal
 */
export const iconListeners = new Set<() => void>();

const notify = () => iconListeners.forEach((listener) => listener());

/**
 * Registers icons by name. Values are SVG strings, for example the exports of
 * `@heliumui/icons`. Registering a name again replaces it, and icons already on the page
 * update.
 *
 * @param icons - Map of icon name to SVG markup.
 */
export function registerIcons(icons: Record<string, string>): void {
  for (const [name, svg] of Object.entries(icons)) registry.set(name, svg);
  notify();
}

/**
 * Sets the function that loads icons missing from the registry, or `null` to remove it.
 * Results are cached by name until the resolver changes; a failed load is retried the next
 * time the name is used. The CDN build of `ui-icon` sets a resolver that loads
 * `cdn/icons/<name>.svg`.
 *
 * @param fn - Returns the SVG markup for a name, or rejects.
 */
export function setIconResolver(fn: IconResolver | null): void {
  resolver = fn;
  loads.clear();
  notify();
}

/** A registered icon's markup. @internal */
export const registered = (name: string): string | undefined => registry.get(name);

function cached(key: string, load: () => Promise<string>): Promise<string | undefined> {
  let promise = loads.get(key);
  if (!promise) {
    promise = load().then(String, () => {
      loads.delete(key);
      return undefined;
    });
    loads.set(key, promise);
  }
  return promise;
}

/** Loads a name through the resolver, or `undefined` when there is none. @internal */
export const resolveIcon = (name: string): Promise<string | undefined> | undefined =>
  resolver ? cached(name, () => resolver!(name)) : undefined;

/** Fetches SVG markup, rejecting on an HTTP error. @internal */
export const fetchIcon = (url: string | URL): Promise<string> =>
  fetch(url).then((response) => (response.ok ? response.text() : Promise.reject(response.status)));

/** Loads an icon from a URL (`src`). @internal */
export const loadIcon = (url: string): Promise<string | undefined> =>
  cached(`url:${url}`, () => fetchIcon(url));

/** A sanitised clone of the markup, or `null` when it cannot be parsed. @internal */
export function iconNode(source: string): SVGSVGElement | null {
  if (!parsed.has(source)) parsed.set(source, parseIcon(source));
  return (parsed.get(source)?.cloneNode(true) as SVGSVGElement | undefined) ?? null;
}
