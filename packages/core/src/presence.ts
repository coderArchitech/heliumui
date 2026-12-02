/**
 * `PresenceController` (TDD §7, §11): runs enter and exit transitions and waits for them to
 * finish, so components can emit `ui-after-open` / `ui-after-close` at the right time.
 *
 * @module
 */
import type { ReactiveController, ReactiveControllerHost } from 'lit';

/** Where the element is in its enter/exit cycle. */
export type PresenceStatus = 'closed' | 'opening' | 'open' | 'closing';

/** Options for {@link PresenceController}. */
export interface PresenceOptions {
  /**
   * The element whose animations to wait for (its light subtree is included). Default: the
   * host. Pass the animated element from the shadow root (the `<dialog>` or panel), because
   * `getAnimations({ subtree: true })` does not look into shadow roots.
   */
  target?: () => Element | null | undefined;
  /**
   * The host's `ElementInternals`. When given, the controller mirrors the status into the
   * custom states `:state(opening)`, `:state(open)` and `:state(closing)` for styling.
   */
  internals?: ElementInternals;
}

/** `true` when the user asked for reduced motion. */
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Resolves when every finite animation and transition running on `el` or its subtree has
 * finished or been cancelled. Infinite animations (a spinner) are ignored. Resolves at once
 * under `prefers-reduced-motion: reduce`.
 *
 * @param el - The element to wait for.
 */
export async function animationsFinished(el: Element): Promise<void> {
  if (reducedMotion()) return;
  const running = el
    .getAnimations({ subtree: true })
    .filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime ?? Infinity));
  await Promise.allSettled(running.map((a) => a.finished));
}

/**
 * Tracks an enter/exit cycle around a show and a hide action. Styles do the motion
 * (`@starting-style` and `transition-behavior: allow-discrete`, durations from motion tokens
 * that drop to 0 ms under reduced motion); the controller only sequences and waits.
 *
 * ```ts
 * readonly #presence = new PresenceController(this, {
 *   target: () => this.#dialog, internals: this.#internals,
 * });
 * async show() {
 *   await this.#presence.enter(() => this.#dialog.showModal());
 * }
 * async hide() {
 *   if (await this.#presence.exit(() => this.#dialog.close())) this.emit('ui-after-close');
 * }
 * ```
 *
 * Starting a new cycle supersedes a running one: the earlier promise resolves `false`.
 */
export class PresenceController implements ReactiveController {
  readonly #host: ReactiveControllerHost & Element;
  readonly #options: PresenceOptions;
  #status: PresenceStatus = 'closed';
  #cycle = 0;

  /**
   * @param host - The component.
   * @param options - Target element and optional `ElementInternals` for custom states.
   */
  constructor(host: ReactiveControllerHost & Element, options: PresenceOptions = {}) {
    this.#host = host;
    this.#options = options;
    host.addController(this);
  }

  /** The current status. */
  get status(): PresenceStatus {
    return this.#status;
  }

  #set(status: PresenceStatus) {
    const states = this.#options.internals?.states;
    if (states) {
      states.delete(this.#status);
      if (status !== 'closed') states.add(status);
    }
    this.#status = status;
    this.#host.requestUpdate();
  }

  async #run(during: PresenceStatus, after: PresenceStatus, action: () => void): Promise<boolean> {
    const cycle = ++this.#cycle;
    this.#set(during);
    action();
    const target = this.#options.target?.() ?? this.#host;
    await animationsFinished(target);
    if (cycle !== this.#cycle) return false;
    this.#set(after);
    return true;
  }

  /**
   * Shows the element and waits for its enter transition.
   *
   * @param show - Makes the element visible, for example `() => dialog.showModal()`.
   * @returns `true` when the transition completed, `false` if another cycle superseded it.
   */
  enter(show: () => void): Promise<boolean> {
    return this.#run('opening', 'open', show);
  }

  /**
   * Hides the element and waits for its exit transition.
   *
   * @param hide - Hides the element, for example `() => dialog.close()`.
   * @returns `true` when the transition completed, `false` if another cycle superseded it.
   */
  exit(hide: () => void): Promise<boolean> {
    return this.#run('closing', 'closed', hide);
  }

  hostConnected(): void {}

  hostDisconnected(): void {
    // Drop any pending cycle; a reconnected element starts closed.
    this.#cycle++;
    if (this.#status !== 'closed') this.#set('closed');
  }
}
