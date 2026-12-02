/**
 * `@heliumui/vue` (TDD §15): `v-model` wrappers for the form controls (`UiInput`,
 * `UiCheckbox`, …), `GlobalComponents` types for the wrappers and every raw `ui-*` tag, and
 * `isCustomElement` for the Vue compiler. Other elements are used natively.
 *
 * @module
 */
export * from '../generated/index.js';
export type { UiElementType } from './types.js';

/**
 * Pass to Vue's compiler so `ui-*` tags render as custom elements, not unresolved components:
 * `vue({ template: { compilerOptions: { isCustomElement } } })` in Vite, or
 * `vue: { compilerOptions: { isCustomElement } }` in `nuxt.config.ts`.
 */
export const isCustomElement = (tag: string): boolean => tag.startsWith('ui-');
