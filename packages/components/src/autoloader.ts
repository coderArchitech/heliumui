/**
 * CDN autoloader entry (TDD §5): `cdn/autoloader.js`.
 *
 * ```html
 * <script type="module" src="https://cdn.jsdelivr.net/npm/@heliumui/ui@1/cdn/autoloader.js"></script>
 * <ui-button variant="primary">Save</ui-button>
 * ```
 *
 * Each tag loads `cdn/components/<name>.js` the first time it appears. Importing this module
 * where there is no DOM (SSR, Node) does nothing.
 *
 * @module
 */
import { autoload } from './autoload.js';

/** Tag → component directory. Replaced at build time by `vite.cdn.config.ts`. */
declare const __HELIUMUI_AUTOLOAD__: Record<string, string>;

// Kept in a variable so Vite does not treat `new URL(…, import.meta.url)` as an asset import.
const here = import.meta.url;

if (
  typeof document !== 'undefined' &&
  typeof customElements !== 'undefined' &&
  typeof MutationObserver !== 'undefined'
) {
  autoload({
    tags: __HELIUMUI_AUTOLOAD__,
    load: (key) => import(/* @vite-ignore */ new URL(`components/${key}.js`, here).href),
  });
}
