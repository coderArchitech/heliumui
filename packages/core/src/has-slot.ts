/**
 * `HasSlotController` (TDD §7): tracks whether slots have content, so components can skip
 * rendering empty wrappers.
 *
 * @module
 */
import { isServer, type ReactiveController, type ReactiveControllerHost } from 'lit';

/** The name that stands for the default (unnamed) slot. */
export const DEFAULT_SLOT = '[default]';

/**
 * Re-renders the host when one of the watched slots gains or loses content, and answers
 * `has(name)` from the host's light DOM.
 *
 * ```ts
 * readonly #slots = new HasSlotController(this, ['prefix', 'suffix']);
 * render() {
 *   return this.#slots.has('prefix')
 *     ? html`<span part="prefix"><slot name="prefix"></slot></span>`
 *     : html`<slot name="prefix" hidden></slot>`;
 * }
 * ```
 *
 * Keep the `<slot>` in the template even when it is empty (hidden), or `slotchange` never
 * fires when content is added later. On the server `has()` returns `true`, so every wrapper
 * renders and the client prunes empty ones after hydration (TDD §18).
 */
export class HasSlotController implements ReactiveController {
  readonly #host: ReactiveControllerHost & HTMLElement;
  readonly #names: readonly string[];

  /**
   * @param host - The component.
   * @param names - Slot names to watch. Use `'[default]'` for the default slot.
   */
  constructor(host: ReactiveControllerHost & HTMLElement, names: readonly string[]) {
    this.#host = host;
    this.#names = names;
    host.addController(this);
  }

  /**
   * Whether the slot has content: an element assigned to it or, for the default slot,
   * non-whitespace text.
   *
   * @param name - A slot name, or `'[default]'`.
   */
  has(name: string): boolean {
    if (isServer) return true;
    for (const node of this.#host.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (name === DEFAULT_SLOT && node.textContent!.trim()) return true;
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const slot = (node as Element).getAttribute('slot') ?? '';
        if (slot === (name === DEFAULT_SLOT ? '' : name)) return true;
      }
    }
    return false;
  }

  #onSlotChange = (event: Event) => {
    const slot = event.target as HTMLSlotElement;
    if (this.#names.includes(slot.name || DEFAULT_SLOT)) this.#host.requestUpdate();
  };

  hostConnected(): void {
    this.#host.shadowRoot?.addEventListener('slotchange', this.#onSlotChange);
  }

  hostDisconnected(): void {
    this.#host.shadowRoot?.removeEventListener('slotchange', this.#onSlotChange);
  }
}
