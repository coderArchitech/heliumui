/**
 * CDN entry for `ui-icon` (`cdn/components/icon.js`, TDD §16): defines the element and sets
 * an icon resolver that loads `cdn/icons/<name>.svg` from the same CDN release, so
 * `<ui-icon name="save">` works with the autoloader and no registration. Apps can still call
 * `registerIcons()` (checked first) or replace the resolver with `setIconResolver()`.
 *
 * Built by `vite.cdn.config.ts` only; the npm build skips this file.
 *
 * @module
 */
import { fetchIcon, setIconResolver } from './registry.js';

export * from './define.js';

const here = import.meta.url;

setIconResolver((name) =>
  /^[a-z0-9-]+$/.test(name)
    ? fetchIcon(new URL(`../icons/${name}.svg`, here))
    : Promise.reject(new Error(name)),
);
