/**
 * `RovingTabindexController` (TDD §7, §12): one tabbable item in a composite widget, moved
 * with the arrow keys, Home and End. ArrowLeft and ArrowRight swap in right-to-left text.
 *
 * @module
 */
import type { ReactiveController, ReactiveControllerHost } from 'lit';
import type { KeyboardMap } from './keyboard.js';

/** Which arrow keys move focus. */
export type RovingOrientation = 'horizontal' | 'vertical' | 'both';

/** Options for {@link RovingTabindexController}. */
export interface RovingTabindexOptions<T extends HTMLElement = HTMLElement> {
  /** The items in DOM order, disabled ones included. Called on every key press and sync. */
  items: () => readonly T[];
  /** Which arrow keys move focus. Default `'both'`. */
  orientation?: RovingOrientation;
  /** Wrap from the last item to the first and back. Default `true`. */
  wrap?: boolean;
  /**
   * Items that keys and `sync()` skip. Default: items with a `disabled` attribute or
   * `aria-disabled="true"`.
   */
  skip?: (item: T) => boolean;
  /**
   * Text direction for ArrowLeft and ArrowRight. Default: the host's computed `direction`,
   * read on each key press. Pass `() => this.localize.dir` when the component has one.
   */
  dir?: () => 'ltr' | 'rtl';
  /**
   * Called after a key press moved focus to `item`, for widgets where selection follows
   * focus (radio group, tabs with automatic activation). Not called for `setActive()`.
   */
  onMove?: (item: T, event: KeyboardEvent) => void;
}

/**
 * The keys the controller handles, as data (TDD §12). Components copy the rows that apply to
 * their orientation into their own keyboard map.
 */
export const rovingTabindexKeyboard = [
  { keys: ['ArrowRight'], action: 'Focus next item (previous in RTL); horizontal' },
  { keys: ['ArrowLeft'], action: 'Focus previous item (next in RTL); horizontal' },
  { keys: ['ArrowDown'], action: 'Focus next item; vertical' },
  { keys: ['ArrowUp'], action: 'Focus previous item; vertical' },
  { keys: ['Home'], action: 'Focus first item' },
  { keys: ['End'], action: 'Focus last item' },
] as const satisfies KeyboardMap;

const isDisabled = (item: HTMLElement) =>
  item.hasAttribute('disabled') || item.getAttribute('aria-disabled') === 'true';

/**
 * Keeps exactly one item at `tabindex="0"` and the rest at `-1`, and moves focus between them
 * with the arrow keys, Home and End (APG roving tabindex). It listens for `keydown` and
 * `focusin` on the host only while the host is connected, so clicking an item also makes it
 * the tabbable one.
 *
 * ```ts
 * readonly #roving = new RovingTabindexController(this, {
 *   items: () => [...this.querySelectorAll<UiRadio>(':scope > ui-radio')],
 *   onMove: (radio) => this.#select(radio),
 * });
 * #onSlotChange() { this.#roving.sync(); }
 * ```
 */
export class RovingTabindexController<
  T extends HTMLElement = HTMLElement,
> implements ReactiveController {
  readonly #host: ReactiveControllerHost & HTMLElement;
  readonly #options: RovingTabindexOptions<T>;
  #active: T | undefined;

  /**
   * @param host - The composite component.
   * @param options - Items, orientation and callbacks.
   */
  constructor(host: ReactiveControllerHost & HTMLElement, options: RovingTabindexOptions<T>) {
    this.#host = host;
    this.#options = options;
    host.addController(this);
  }

  /** The item that is currently tabbable. */
  get active(): T | undefined {
    return this.#active;
  }

  #skip(item: T) {
    return (this.#options.skip ?? isDisabled)(item);
  }

  /**
   * Makes `item` the tabbable one, without moving focus unless `focus` is true. Call it when
   * the selection changes from code (the checked radio, the selected tab).
   */
  setActive(item: T | undefined, focus = false): void {
    this.#active = item;
    this.sync();
    if (focus) item?.focus();
  }

  /**
   * Re-applies `tabindex` to the current items. Call after the items change (`slotchange`).
   * Keeps the active item while it is present and not skipped, else picks the first item
   * that is not skipped. Runs after every host update too.
   */
  sync(): void {
    const items = this.#options.items();
    const active = this.#active;
    if (!active || !items.includes(active) || this.#skip(active)) {
      this.#active = items.find((item) => !this.#skip(item));
    }
    for (const item of items) item.tabIndex = item === this.#active ? 0 : -1;
  }

  /**
   * The innermost item that contains the event's origin, crossing shadow roots (items may
   * nest, as in a tree).
   */
  #itemOf(event: Event) {
    const items: readonly EventTarget[] = this.#options.items();
    return event.composedPath().find((node) => items.includes(node)) as T | undefined;
  }

  /** The step for a key: -1/1 (previous/next), or ±Infinity for Home/End; 0 if unhandled. */
  #step(key: string) {
    const orientation = this.#options.orientation ?? 'both';
    const horizontal = orientation !== 'vertical';
    const vertical = orientation !== 'horizontal';
    if (key === 'Home') return -Infinity;
    if (key === 'End') return Infinity;
    if (vertical && key === 'ArrowDown') return 1;
    if (vertical && key === 'ArrowUp') return -1;
    if (horizontal && (key === 'ArrowRight' || key === 'ArrowLeft')) {
      const rtl = (this.#options.dir?.() ?? getComputedStyle(this.#host).direction) === 'rtl';
      return (key === 'ArrowRight') !== rtl ? 1 : -1;
    }
    return 0;
  }

  /**
   * Handles a `keydown`. The controller already listens on the host; call this only for key
   * events that do not reach the host.
   */
  handleKeydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const step = this.#step(event.key);
    const from = step && this.#itemOf(event);
    if (!from) return;
    const items = this.#options.items().filter((item) => item === from || !this.#skip(item));
    const last = items.length - 1;
    let index = items.indexOf(from);
    if (step === -Infinity) index = 0;
    else if (step === Infinity) index = last;
    else if (this.#options.wrap ?? true) index = (index + step + items.length) % items.length;
    else index = Math.min(last, Math.max(0, index + step));
    let next = items[index]!;
    // `from` stays in the list so a step starts at it; it is never a target if skipped.
    if (this.#skip(next)) next = items[step < 0 ? index + 1 : index - 1] ?? from;
    event.preventDefault();
    if (next === from) return;
    this.setActive(next, true);
    this.#options.onMove?.(next, event);
  };

  #onFocusIn = (event: FocusEvent) => {
    const item = this.#itemOf(event);
    if (item && item !== this.#active && !this.#skip(item)) this.setActive(item);
  };

  hostConnected(): void {
    this.#host.addEventListener('keydown', this.handleKeydown);
    this.#host.addEventListener('focusin', this.#onFocusIn);
  }

  hostUpdated(): void {
    this.sync();
  }

  hostDisconnected(): void {
    this.#host.removeEventListener('keydown', this.handleKeydown);
    this.#host.removeEventListener('focusin', this.#onFocusIn);
  }
}
