/**
 * CDN entry for `ui-icon-button` (`cdn/components/icon-button.js`, TDD §16): defines the
 * element and loads the `ui-icon` CDN entry, which sets the icon resolver for
 * `cdn/icons/<name>.svg` (and defines `ui-icon`). So `<ui-icon-button icon="close">` works with
 * the autoloader and no registration.
 *
 * Built by `vite.cdn.config.ts` only; the npm build skips this file.
 *
 * @module
 */
import '../icon/cdn.js';

export * from './define.js';
