/**
 * `testKeyboardMap()`: replays every key in a component's exported keyboard map with real
 * browser key presses and asserts that each one did something (TDD §12, §21).
 *
 * @module
 */
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';

/**
 * Structural copy of `KeyboardMap` from `@heliumui/core`, so this helper does not depend on
 * core (core's tests depend on this package, and workspace cycles are not allowed).
 */
export type KeyboardMapLike = readonly {
  readonly keys: readonly string[];
  readonly action: string;
}[];

/** What a key press did, as seen by the default assertion. */
export interface KeyEffects {
  /** The deepest focused element changed (focus moved). */
  focusMoved: boolean;
  /** Attributes, children or text changed in the element's light DOM or open shadow root. */
  domChanged: boolean;
  /** A handler called `preventDefault()` on the `keydown`. */
  defaultPrevented: boolean;
  /** Names of the watched events that fired from inside the element. */
  events: string[];
}

/** Passed to `setup` and to per-key assertions. */
export interface KeyContext<T extends HTMLElement> {
  /** The element under test. */
  el: T;
  /** The key being replayed, exactly as written in the map (`ArrowRight`, `Shift+Tab`, `' '`). */
  key: string;
  /** The map entry the key belongs to. */
  action: string;
  /** What the press did. Only filled in for assertions, not for `setup`. */
  effects: KeyEffects;
}

/** Options for {@link testKeyboardMap}. */
export interface TestKeyboardMapOptions<T extends HTMLElement> {
  /**
   * Runs before each key press to put the element in a known state. The default focuses
   * `el`. Focus must be inside `el` when it returns.
   */
  setup?: (ctx: Omit<KeyContext<T>, 'effects'>) => void | Promise<void>;
  /**
   * Exact assertions per key, keyed by the key as written in the map. A key listed here
   * skips the default "did something" assertion. Keys not in the map are an error, so the
   * map and the test cannot drift.
   */
  expect?: Readonly<Record<string, (ctx: KeyContext<T>) => void | Promise<void>>>;
  /**
   * Events that count as an effect, in addition to `click`, `input` and `change`, for
   * example `['ui-select']`.
   */
  events?: readonly string[];
}

const DEFAULT_EVENTS = ['click', 'input', 'change'];

/** The focused element, following open shadow roots down. */
function deepActiveElement(): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

/** Is `node` `el` or inside it, crossing shadow boundaries? */
function containsDeep(el: Element, node: Node | null): boolean {
  for (let n = node; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) {
    if (n === el) return true;
  }
  return false;
}

/** Converts a map key (`ArrowRight`, `' '`, `a`, `Shift+Tab`) to `userEvent.keyboard` text. */
export function toKeyboardText(key: string): string {
  const parts = key.length > 1 && key.includes('+') ? key.split('+') : [key];
  const main = parts.pop()!;
  const press = main === '{' || main === '[' ? main + main : main.length === 1 ? main : `{${main}}`;
  const down = parts.map((m) => `{${m}>}`).join('');
  const up = parts
    .reverse()
    .map((m) => `{/${m}}`)
    .join('');
  return down + press + up;
}

async function settle(el: HTMLElement): Promise<void> {
  await (el as HTMLElement & { updateComplete?: Promise<unknown> }).updateComplete;
}

/**
 * Replays every key of every entry in `map` against `el` and asserts its effect.
 *
 * Before each key, `setup` runs (by default `el.focus()`), and focus must then be inside `el`.
 * After the press, the per-key assertion from `options.expect` runs if there is one.
 * Otherwise the press must have had an observable effect: focus moved, the element's DOM
 * changed, the `keydown` default was prevented, or a watched event fired.
 *
 * ```ts
 * await testKeyboardMap(el, tabsKeyboard, {
 *   expect: { End: () => expect(el.selected).toBe('last') },
 * });
 * ```
 *
 * @param el - The element under test, already rendered (see `fixture()`).
 * @param map - The component's exported keyboard map.
 * @param options - Setup, exact per-key assertions and extra events to watch.
 */
export async function testKeyboardMap<T extends HTMLElement>(
  el: T,
  map: KeyboardMapLike,
  options: TestKeyboardMapOptions<T> = {},
): Promise<void> {
  const mapped = new Set(map.flatMap((entry) => entry.keys));
  const unknown = Object.keys(options.expect ?? {}).filter((key) => !mapped.has(key));
  if (unknown.length) {
    throw new Error(`testKeyboardMap(): expect lists keys that are not in the map: ${unknown}`);
  }
  const watched = [...DEFAULT_EVENTS, ...(options.events ?? [])];
  const setup = options.setup ?? (({ el }) => el.focus());

  for (const { keys, action } of map) {
    for (const key of keys) {
      const label = `${JSON.stringify(key)} (${action})`;
      await setup({ el, key, action });
      await settle(el);
      expect(
        containsDeep(el, deepActiveElement()),
        `${label}: focus is not inside the element`,
      ).toBe(true);

      const effects: KeyEffects = {
        focusMoved: false,
        domChanged: false,
        defaultPrevented: false,
        events: [],
      };
      const before = deepActiveElement();
      const observer = new MutationObserver(() => {
        effects.domChanged = true;
      });
      const init = { subtree: true, childList: true, attributes: true, characterData: true };
      observer.observe(el, init);
      if (el.shadowRoot) observer.observe(el.shadowRoot, init);
      const onKeydown = (event: KeyboardEvent) => {
        if (event.defaultPrevented) effects.defaultPrevented = true;
      };
      const onEvent = (event: Event) => {
        if (containsDeep(el, event.composedPath()[0] as Node)) effects.events.push(event.type);
      };
      window.addEventListener('keydown', onKeydown);
      for (const type of watched) window.addEventListener(type, onEvent, true);

      try {
        await userEvent.keyboard(toKeyboardText(key));
        await settle(el);
        if (observer.takeRecords().length > 0) effects.domChanged = true;
        effects.focusMoved = deepActiveElement() !== before;
      } finally {
        observer.disconnect();
        window.removeEventListener('keydown', onKeydown);
        for (const type of watched) window.removeEventListener(type, onEvent, true);
      }

      const assertKey = options.expect?.[key];
      if (assertKey) {
        await assertKey({ el, key, action, effects });
      } else {
        const didSomething =
          effects.focusMoved ||
          effects.domChanged ||
          effects.defaultPrevented ||
          effects.events.length > 0;
        expect(didSomething, `${label} had no observable effect`).toBe(true);
      }
    }
  }
}
