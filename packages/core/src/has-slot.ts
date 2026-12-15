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
 * renders. A server-rendered host (its Declarative Shadow DOM exists when it upgrades) keeps
 * answering `true` for the render that hydrates, so the client's first render matches the
 * server's, and prunes empty wrappers in the update after it (TDD §18).
 */
export class HasSlotController implements ReactiveController {
  readonly #host: ReactiveControllerHost & HTMLElement;
  readonly #names: readonly string[];
  /** The server-rendered shadow root, until the host has hydrated. */
  #ssr: ShadowRoot | null;

  /**
   * @param host - The component.
   * @param names - Slot names to watch. Use `'[default]'` for the default slot.
   */
  constructor(host: ReactiveControllerHost & HTMLElement, names: readonly string[]) {
    this.#host = host;
    this.#names = names;
    host.addController(this);
    // Declarative Shadow DOM exists before upgrade: answer as the server did for the render
    // that hydrates, then prune, after that update (no change-in-update warning).
    if ((this.#ssr = host.shadowRoot)) {
      host.updateComplete.then(() => {
        this.#ssr = null;
        host.requestUpdate();
      });
    }
  }

  /**
   * Whether the slot has content: an element assigned to it or, for the default slot,
   * non-whitespace text.
   *
   * @param name - A slot name, or `'[default]'`.
   */
  has(name: string): boolean {
    if (isServer || this.#ssr) return true;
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
