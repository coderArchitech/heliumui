/**
 * Open modals (TDD §11 "Dialog specifics", "Stacking edge cases"): a stack of the modal
 * dialogs that are open, the reference-counted scroll lock, and a change signal.
 *
 * A modal `<dialog>` makes everything outside its flat-tree subtree inert, top layer or not
 * (spike S4). Content that must stay usable while a modal is open (the toast region, the
 * `announce()` live regions) moves into the topmost modal's light DOM, into its `live` slot,
 * and back out when it closes. This module tells it where to go.
 *
 * @module
 */

/** Open modals, topmost last. */
const modals: HTMLElement[] = [];
const listeners = new Set<() => void>();
/** `<html>` inline styles from before the lock, restored when the last modal closes. */
let saved: [string, string] | undefined;

/** The topmost open modal (its host element), if any. */
export const topModal = (): HTMLElement | undefined => modals.at(-1);

/**
 * Moves `el` into the topmost open modal's `live` slot, or back to `document.body` when no
 * modal is open. Does nothing when it is already there. Moving disconnects and reconnects
 * `el`, so it must keep its state outside connection callbacks.
 *
 * @param el - An element that must stay interactive or announced while a modal is open.
 */
export function placeInModal(el: Element): void {
  const root = topModal() ?? document.body;
  if (el.parentNode === root) return;
  if (root === document.body) el.removeAttribute('slot');
  else el.slot = 'live';
  root.append(el);
}

/**
 * Calls `listener` after a modal opens or closes, until the returned function is called.
 *
 * @param listener - Called with no arguments; read {@link topModal} for the new state.
 * @returns A function that removes the listener.
 */
export function onModalChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function changed() {
  const root = document.documentElement.style;
  if (modals.length && !saved) {
    saved = [root.overflow, root.scrollbarGutter];
    // `scrollbar-gutter` keeps the page from shifting when its scrollbar goes away. Only
    // reserve it when there was a scrollbar: otherwise the gutter itself shifts the page and
    // leaves a gap beside edge-pinned panels such as the drawer.
    const scrollbar = innerWidth > document.documentElement.clientWidth;
    root.overflow = 'hidden';
    if (scrollbar) root.scrollbarGutter = 'stable';
  } else if (!modals.length && saved) {
    [root.overflow, root.scrollbarGutter] = saved;
    saved = undefined;
  }
  for (const listener of [...listeners]) listener();
}

/**
 * Records that `host`'s modal opened: pushes it on the stack, locks page scrolling (counted, so
 * stacked modals unlock correctly) and notifies {@link onModalChange} listeners. Call it after
 * `showModal()`, so content moved into the modal is shown above it.
 *
 * @param host - The modal's host element, which has a `live` slot inside its `<dialog>`.
 */
export function modalOpened(host: HTMLElement): void {
  if (modals.includes(host)) return;
  modals.push(host);
  changed();
}

/**
 * Records that `host`'s modal closed: removes it from the stack, unlocks scrolling when it was
 * the last one and notifies listeners.
 *
 * @param host - The modal's host element.
 */
export function modalClosed(host: HTMLElement): void {
  const index = modals.indexOf(host);
  if (index < 0) return;
  modals.splice(index, 1);
  changed();
}
