/**
 * Development build of `@heliumui/core/env` (TDD §5, §7).
 *
 * Bundlers resolve this file under the `development` export condition (dev servers, Vitest,
 * Storybook). Production builds get `env.prod.ts` instead, so every `if (DEV)` branch folds
 * away and no warning code ships.
 *
 * @module
 */

/**
 * `true` in development builds. Guard dev-only diagnostics with `if (DEV) { … }`.
 *
 * Typed as `boolean` (not the literal `true`) so code that branches on it type-checks the
 * same against both builds.
 */
export const DEV: boolean = true;
