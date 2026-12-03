/**
 * Pure selection reducers. Selection is keyed by `rowKey`, never by index, so it survives
 * sorting, filtering and paging.
 *
 * @module
 */
import type { SelectionMode, SelectionState } from './types.js';

/** Empty selection. */
export const NO_SELECTION: SelectionState = Object.freeze({
  mode: 'some',
  keys: new Set<string>(),
});

/** `true` when the row with `key` is selected. */
export function isKeySelected(selection: SelectionState, key: string): boolean {
  return selection.mode === 'some' ? selection.keys.has(key) : !selection.except.has(key);
}

/**
 * Selects or deselects one row. `selected` defaults to the opposite of the current state. In
 * `single` mode selecting a row replaces the selection; in `none` mode nothing changes.
 */
export function selectKey(
  selection: SelectionState,
  mode: SelectionMode,
  key: string,
  selected = !isKeySelected(selection, key),
): SelectionState {
  if (mode === 'none' || isKeySelected(selection, key) === selected) return selection;
  if (mode === 'single') return selected ? { mode: 'some', keys: new Set([key]) } : NO_SELECTION;
  if (selection.mode === 'some') {
    const keys = new Set(selection.keys);
    if (selected) keys.add(key);
    else keys.delete(key);
    return { mode: 'some', keys };
  }
  const except = new Set(selection.except);
  if (selected) except.delete(key);
  else except.add(key);
  return { mode: 'all', except };
}

/**
 * Number of selected rows. `total` is needed for the `all` form (rows in the result set).
 */
export function selectedCount(selection: SelectionState, total: number): number {
  return selection.mode === 'some'
    ? selection.keys.size
    : Math.max(0, total - selection.except.size);
}
