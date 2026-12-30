/**
 * `ResizeController` (TDD §7, §25): size observation through one `ResizeObserver` shared by
 * every instance on the page.
 *
 * @module
 */
import type { ReactiveController, ReactiveControllerHost } from 'lit';

/** Called with the element's latest `ResizeObserverEntry`. */
export type ResizeCallback = (entry: ResizeObserverEntry) => void;

/** Options for {@link ResizeController}. */
export interface ResizeControllerOptions {
  /** Called on every size change, inside the observer callback (a safe time to read layout). */
  callback: ResizeCallback;
  /**
   * The element to observe. Default: the host. Evaluated when the host connects and after
   * each update, so it may return an element from the shadow root once it has rendered.
   */
  target?: () => Element | null | undefined;
}

const callbacks = new Map<Element, Set<ResizeCallback>>();
let shared: ResizeObserver | undefined;
let laidOut: Element | undefined;

/**
 * Lays out the document once, a microtask after the first `observe()` of a batch. WebKit
 * gathers observations without laying out first, so a target observed while the document
 * waits for its first layout (an Angular production build loads its stylesheet asynchronously)
 * had no box and was reported at 0 × 0. Its real size then changed within the same rendering
 * update, too shallow to deliver, and WebKit logged "ResizeObserver loop completed with
 * undelivered notifications".
 */
function layOut(el: Element) {
  if (laidOut) return;
  laidOut = el;
  queueMicrotask(() => {
    if (laidOut?.isConnected) laidOut.getBoundingClientRect();
    laidOut = undefined;
  });
}

function observe(el: Element, callback: ResizeCallback) {
  shared ??= new ResizeObserver((entries) => {
    for (const entry of entries) callbacks.get(entry.target)?.forEach((cb) => cb(entry));
  });
  let set = callbacks.get(el);
  if (!set) callbacks.set(el, (set = new Set()));
  else shared.unobserve(el); // re-observe so the new callback gets an initial entry too
  set.add(callback);
  shared.observe(el);
  layOut(el);
}

function unobserve(el: Element, callback: ResizeCallback) {
  const set = callbacks.get(el);
  if (!set?.delete(callback) || set.size) return;
  callbacks.delete(el);
  shared!.unobserve(el);
  if (!callbacks.size) {
    shared!.disconnect();
    shared = undefined;
  }
}

/** Number of elements the shared observer watches. For tests and diagnostics. */
export const observedCount = (): number => callbacks.size;

/**
 * Calls `callback` when the target's size changes. All instances share one `ResizeObserver`,
 * which exists only while something is observed.
 *
 * ```ts
 * readonly #resize = new ResizeController(this, {
 *   target: () => this.renderRoot.querySelector('[part="list"]'),
 *   callback: (entry) => { this.#overflowing = entry.target.scrollWidth > entry.contentRect.width; },
 * });
 * ```
 */
export class ResizeController implements ReactiveController {
  readonly #host: ReactiveControllerHost & Element;
  readonly #options: ResizeControllerOptions;
  #target: Element | undefined;
  #callback: ResizeCallback;

  /**
   * @param host - The component.
   * @param options - Callback and target.
   */
  constructor(host: ReactiveControllerHost & Element, options: ResizeControllerOptions) {
    this.#host = host;
    this.#options = options;
    this.#callback = (entry) => this.#options.callback(entry);
    host.addController(this);
  }

  #sync() {
    const next = (this.#options.target ? this.#options.target() : this.#host) ?? undefined;
    if (next === this.#target) return;
    if (this.#target) unobserve(this.#target, this.#callback);
    this.#target = next;
    if (next) observe(next, this.#callback);
  }

  hostConnected(): void {
    this.#sync();
  }

  hostUpdated(): void {
    this.#sync();
  }

  hostDisconnected(): void {
    if (this.#target) unobserve(this.#target, this.#callback);
    this.#target = undefined;
  }
}
