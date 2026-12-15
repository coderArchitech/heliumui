/**
 * `TypeaheadController` (TDD §7, §12): jump to an item by typing the first letters of its
 * text. Keys typed within 500 ms of each other build one search string.
 *
 * @module
 */
import type { ReactiveController, ReactiveControllerHost } from 'lit';

/** Options for {@link TypeaheadController}. */
export interface TypeaheadOptions<T extends object = HTMLElement> {
  /**
   * The items in DOM order, disabled ones included. Called on every key press. Items may be
   * data objects (a data-driven list) when `text` and `skip` are given.
   */
  items: () => readonly T[];
  /** The item the search starts after, usually the focused or selected one. */
  current?: () => T | undefined;
  /** Called with the matching item. The component focuses or selects it. */
  onMatch: (item: T, event: KeyboardEvent) => void;
  /** The text an item is matched by. Default: its trimmed `textContent` (elements only). */
  text?: (item: T) => string;
  /**
   * Items that are never matched. Default: elements with a `disabled` attribute or
   * `aria-disabled="true"`; data items are never skipped.
   */
  skip?: (item: T) => boolean;
  /**
   * Listen for `keydown` on the host. Default `true`. Pass `false` and call
   * `handleKeydown()` yourself when the keys arrive somewhere else (a select's closed
   * trigger) or must be ordered after other handlers.
   */
  listen?: boolean;
  /** Milliseconds after which the next key starts a new search. Default 500. */
  timeout?: number;
}

const isDisabled = (item: object) =>
  'hasAttribute' in item &&
  ((item as Element).hasAttribute('disabled') ||
    (item as Element).getAttribute('aria-disabled') === 'true');

/**
 * Matches typed characters against the items' text (APG typeahead): case-insensitive prefix
 * match, searching from the item after `current()` and wrapping. Typing the same character
 * again cycles through the items that start with it. Space counts only inside a search, so it
 * still activates items otherwise. The buffer expires by timestamp, so there is no timer to
 * clean up.
 *
 * ```ts
 * readonly #typeahead = new TypeaheadController(this, {
 *   items: () => this.#items,
 *   current: () => this.#roving.active,
 *   onMatch: (item) => this.#roving.setActive(item, true),
 * });
 * ```
 */
export class TypeaheadController<T extends object = HTMLElement> implements ReactiveController {
  readonly #host: ReactiveControllerHost & HTMLElement;
  readonly #options: TypeaheadOptions<T>;
  #buffer = '';
  #last = 0;

  /**
   * @param host - The component.
   * @param options - Items, the current item and the match callback.
   */
  constructor(host: ReactiveControllerHost & HTMLElement, options: TypeaheadOptions<T>) {
    this.#host = host;
    this.#options = options;
    host.addController(this);
  }

  /** The search string typed so far, empty once it has expired. */
  get buffer(): string {
    return Date.now() - this.#last > (this.#options.timeout ?? 500) ? '' : this.#buffer;
  }

  /** Forgets the search string, for example when the list closes. */
  reset(): void {
    this.#buffer = '';
  }

  /**
   * Handles a `keydown`; returns whether it matched an item (and called `preventDefault()`).
   * Ignores keys with Ctrl, Alt or Meta, keys that are not one character, and a leading space.
   */
  handleKeydown = (event: KeyboardEvent): boolean => {
    const { key } = event;
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return false;
    let buffer = this.buffer;
    if ([...key].length !== 1 || (key === ' ' && !buffer)) return false;
    buffer += key.toLocaleLowerCase();
    this.#buffer = buffer;
    this.#last = Date.now();
    // "aaa" cycles through the items that start with "a".
    const repeated = [...buffer].every((char) => char === buffer[0]);
    const search = repeated ? buffer[0]! : buffer;
    const { items: list, current, text, skip = isDisabled } = this.#options;
    const items = list();
    const index = items.indexOf(current?.() as T);
    // A longer search may still match the current item; a single character moves on.
    const start = index < 0 ? 0 : index + (search.length > 1 ? 0 : 1);
    for (let i = 0; i < items.length; i++) {
      const item = items[(start + i) % items.length]!;
      const label = text ? text(item) : ((item as Node).textContent ?? '').trim();
      if (!skip(item) && label.toLocaleLowerCase().startsWith(search)) {
        event.preventDefault();
        this.#options.onMatch(item, event);
        return true;
      }
    }
    return false;
  };

  hostConnected(): void {
    if (this.#options.listen ?? true) this.#host.addEventListener('keydown', this.handleKeydown);
  }

  hostDisconnected(): void {
    this.#host.removeEventListener('keydown', this.handleKeydown);
  }
}
