/**
 * Keyboard map types (TDD §12 "Keyboard maps as data"). Type-only: emits no runtime code.
 *
 * @module
 */

/** One row of a component's keyboard map. */
export interface KeyboardMapEntry {
  /**
   * `KeyboardEvent.key` values that trigger the action, for example `['Enter', ' ']`.
   * Combinations join modifiers with `+`, for example `Shift+Tab`.
   */
  readonly keys: readonly string[];
  /** What the keys do, written for the docs keyboard table. */
  readonly action: string;
}

/**
 * A component's keyboard map. The same object drives the implementation, the docs table and
 * `testKeyboardMap()`, so the three cannot drift.
 *
 * ```ts
 * export const tabsKeyboard = [
 *   { keys: ['Home'], action: 'Focus first tab' },
 * ] as const satisfies KeyboardMap;
 * ```
 */
export type KeyboardMap = readonly KeyboardMapEntry[];
