/**
 * Production build of `@heliumui/core/env` (TDD §5, §7).
 *
 * The `default` export condition resolves here. Minifiers fold `DEV` to `false` and drop the
 * dev-only branches that check it.
 *
 * @module
 */

/**
 * `false` in production builds. Guard dev-only diagnostics with `if (DEV) { … }`.
 *
 * Typed as `boolean` (not the literal `false`) so code that branches on it type-checks the
 * same against both builds.
 */
export const DEV: boolean = false;
