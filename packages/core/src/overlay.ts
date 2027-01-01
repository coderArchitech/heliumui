/**
 * `OverlayController` (TDD §7, §11): opens and closes a top-layer panel (`[popover]` or
 * `<dialog>`), handles dismissal and focus return, and keeps the host's `open` property in
 * sync.
 *
 * @module
 */
import type { ReactiveController, ReactiveControllerHost } from 'lit';
import type { Placement } from './position-fallback.js';

export type { Placement } from './position-fallback.js';

/**
 * Why an overlay is closing. Components may pass their own sources to `requestClose()`, for
 * example `'close-button'`.
 *
 * - `escape`: Escape on a `<dialog>` or a `popover="manual"` panel (cancelable).
 * - `backdrop`: a click on a modal dialog's backdrop with `lightDismiss` on (cancelable).
 * - `light-dismiss`: the browser closed the panel itself: an outside click or Escape on a
 *   `popover="auto"` panel, or a dialog closed natively. Not cancelable, because the browser
 *   has already closed it.
 */
export type OverlayCloseSource = 'escape' | 'backdrop' | 'light-dismiss' | (string & {});

/** `detail` of the `ui-close` event. */
export interface OverlayCloseDetail {
  /** What closed the overlay. */
  source: OverlayCloseSource;
}

/** A component that owns an overlay: it has an `open` property. */
export type OverlayHost = ReactiveControllerHost & HTMLElement & { open: boolean };

/** Options for {@link OverlayController}. */
export interface OverlayOptions {
  /** The panel in the host's shadow root: a `[popover]` element or a `<dialog>`. */
  panel: () => HTMLElement | null | undefined;
  /**
   * The anchor the panel is placed against. With it, the panel is shifted into view at the
   * viewport edge, and engines without CSS anchor positioning place it with the JavaScript
   * fallback. Leave it out for dialogs and panels pinned to the viewport.
   */
  anchor?: () => Element | null | undefined;
  /** Placement for the fallback positioner. Default `block-end`. */
  placement?: Placement;
  /** A `<dialog>` opens with `showModal()` unless this returns `false` (then `show()`). */
  modal?: () => boolean;
  /** A dialog closes on a backdrop click when this returns `true`. */
  lightDismiss?: () => boolean;
  /** The host's `ElementInternals`, to mirror the open state as `:state(open)`. */
  internals?: ElementInternals;
  /**
   * `false` turns off focus return, for overlays that never take focus (a tooltip): its
   * trigger keeps focus, and focus leaving the trigger must not be pulled back. Default `true`.
   */
  returnFocus?: boolean;
}

/** Open overlays, innermost last. Only the top one reacts to Escape. */
const stack: OverlayController[] = [];

/** `true` when CSS anchor positioning is supported, so the fallback is not needed. */
export const supportsAnchorPositioning = (): boolean =>
  typeof CSS !== 'undefined' && CSS.supports('anchor-name: --a');

/**
 * Shift step for anchored panels where CSS anchor positioning is supported (TDD §11, PA-16).
 * `position-try-fallbacks` only flips, so a panel that fits on neither side (a centred
 * tooltip near the inline edge, a submenu at 320 px) would be cut by the viewport. While the
 * panel is open this measures it on open (the `ResizeObserver`'s first callback, after
 * layout) and again when it resizes, crosses a viewport edge (an `IntersectionObserver`: the
 * trigger moved, with no resize or scroll), or the page scrolls or resizes (one read per frame). If
 * the viewport cuts it, it moves the panel on the inline axis with an inline `transform` to
 * `8px` inside the viewport, keeping its left edge in view if it is wider. A panel that is
 * in view stays aligned with its trigger, even at the edge. It never moves the panel on
 * the block axis, so the panel stays next to its trigger. The fit checks of
 * `position-try-fallbacks` ignore transforms, so the shift cannot make the panel flip.
 *
 * @param panel - The open `[popover]` panel.
 * @returns Cleanup: stops tracking and removes the transform.
 */
function shiftIntoView(panel: HTMLElement): () => void {
  const style = panel.style;
  let frame = 0;
  let dx = 0;
  let checks = 0;
  let held = 0;
  const later = () => {
    frame ||= requestAnimationFrame(shift);
  };
  // Each resize, scroll or viewport resize starts a new short run of checks.
  const start = () => {
    checks = held = 0;
    later();
  };
  const shift = () => {
    frame = 0;
    const rect = panel.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    // Where the panel would be without the shift.
    const left = rect.left - dx;
    const right = rect.right - dx;
    const before = dx;
    dx = left < 0 ? 8 - left : right > width ? Math.max(width - 8 - right, 8 - left) : 0;
    style.transform = dx ? `translateX(${dx}px)` : '';
    // An engine may settle the anchored position (or switch to a position-try fallback) a
    // frame or two after the ResizeObserver's first callback, which moves the panel without
    // resizing it (WebKit), even when the first measurement needed no shift. So check again on
    // the next frames until the shift has held for two frames (at most 6 checks).
    held = dx === before ? held + 1 : 0;
    if (held < 2 && ++checks < 6) later();
  };
  const observer = new ResizeObserver(() => {
    checks = held = 0;
    shift();
  });
  observer.observe(panel);
  // Fires when the panel starts or stops fitting in the viewport, whatever moved it. Several
  // thresholds: an engine may never report a fitting panel as exactly 1 (fractional pixels),
  // and a callback fires only when the visible fraction crosses one.
  const edges = new IntersectionObserver(start, { threshold: [0, 0.5, 0.9, 0.99, 1] });
  edges.observe(panel);
  const opts = { capture: true, passive: true };
  addEventListener('scroll', start, opts);
  addEventListener('resize', start, opts);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    edges.disconnect();
    removeEventListener('scroll', start, opts);
    removeEventListener('resize', start, opts);
    style.transform = '';
  };
}

/** The focused element, following open shadow roots down. */
function deepActiveElement(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

/** Is `node` inside `container` in the flat tree (slotted content counts)? */
function flatContains(container: Element, node: Node | null): boolean {
  for (let n = node; n;) {
    if (n === container) return true;
    n = (n as Element).assignedSlot ?? n.parentNode ?? (n as ShadowRoot).host ?? null;
  }
  return false;
}

const isDialog = (el: HTMLElement): el is HTMLDialogElement => el.localName === 'dialog';

/**
 * Drives a top-layer overlay for a component with an `open` property.
 *
 * - Setting `open` (or calling `show()`, `hide()`, `toggle()`) opens or closes the panel
 *   and fires no events.
 * - `requestShow()` and `requestClose(source)` are for user actions: they fire `ui-open`,
 *   and a cancelable `ui-close` (`detail.source`); preventing it keeps the overlay open.
 * - Escape and outside clicks: `popover="auto"` uses native light dismiss; dialogs and
 *   `popover="manual"` panels get a cancelable `ui-close` with `source: 'escape'`.
 * - On open it records the deeply focused element; on close it returns focus there if focus
 *   was inside the panel (or lost to `<body>`), unless `returnFocus` is `false`.
 * - Anchored panels (an `anchor` option) that the viewport would cut are shifted on the
 *   inline axis to `8px` inside it (CSS anchor positioning only flips); where anchor
 *   positioning is missing, it loads `position-fallback` on first open, which also shifts.
 * - Document listeners exist only while the overlay is open, and are removed on disconnect.
 *
 * ```ts
 * @property({ type: Boolean, reflect: true }) open = false;
 * readonly #overlay = new OverlayController(this, {
 *   panel: () => this.renderRoot.querySelector('[part="panel"]'),
 *   anchor: () => this.renderRoot.querySelector('.anchor'),
 *   internals: this.#internals,
 * });
 * #onTriggerClick() { this.open ? this.#overlay.requestClose('trigger') : this.#overlay.requestShow(); }
 * ```
 */
export class OverlayController implements ReactiveController {
  readonly #host: OverlayHost;
  readonly #options: OverlayOptions;
  #panel: HTMLElement | undefined;
  #returnFocus: HTMLElement | undefined;
  #unposition: (() => void) | undefined;

  /**
   * @param host - The component. It must have an `open` property.
   * @param options - Panel, anchor and behaviour.
   */
  constructor(host: OverlayHost, options: OverlayOptions) {
    this.#host = host;
    this.#options = options;
    host.addController(this);
  }

  /** Whether the panel is currently open in the top layer. */
  get isOpen(): boolean {
    return this.#panel !== undefined;
  }

  /** Opens the overlay. Fires no event. */
  show(): void {
    this.#host.open = true;
    this.#sync();
  }

  /** Closes the overlay. Fires no event. */
  hide(): void {
    this.#host.open = false;
    this.#sync();
  }

  /** Opens or closes the overlay. Fires no event. */
  toggle(): void {
    if (this.#host.open) this.hide();
    else this.show();
  }

  /**
   * Opens the overlay in response to a user action and fires `ui-open`.
   *
   * @returns `true` if it opened, `false` if it was already open.
   */
  requestShow(): boolean {
    if (this.#host.open) return false;
    this.show();
    this.#dispatch('ui-open');
    return true;
  }

  /**
   * Closes the overlay in response to a user action. Fires a cancelable `ui-close`; if a
   * listener calls `preventDefault()`, the overlay stays open.
   *
   * @param source - What closed it, as `detail.source`.
   * @returns `true` if it closed.
   */
  requestClose(source: OverlayCloseSource): boolean {
    if (!this.#host.open) return false;
    if (this.#dispatch('ui-close', { source }, true).defaultPrevented) return false;
    this.hide();
    return true;
  }

  #dispatch(type: string, detail?: OverlayCloseDetail, cancelable = false) {
    const event = new CustomEvent(type, { bubbles: true, composed: true, cancelable, detail });
    this.#host.dispatchEvent(event);
    return event;
  }

  /** Makes the panel match the host's `open` property. */
  #sync() {
    const panel = this.#options.panel();
    if (!panel || !this.#host.isConnected) return;
    if (this.#host.open && !this.#panel) this.#open(panel);
    else if (!this.#host.open && this.#panel) this.#close(true);
  }

  #open(panel: HTMLElement) {
    const active = deepActiveElement();
    this.#returnFocus =
      this.#options.returnFocus !== false &&
      active instanceof HTMLElement &&
      active !== document.body
        ? active
        : undefined;
    if (isDialog(panel)) {
      if (this.#options.modal?.() === false) panel.show();
      else panel.showModal();
      panel.addEventListener('cancel', this.#onCancel);
      panel.addEventListener('close', this.#onNativeClose);
      panel.addEventListener('click', this.#onDialogClick);
    } else {
      panel.showPopover();
      panel.addEventListener('beforetoggle', this.#onBeforeToggle);
      if (panel.popover === 'manual') document.addEventListener('keydown', this.#onKeydown);
    }
    this.#panel = panel;
    stack.push(this);
    this.#options.internals?.states.add('open');
    this.#position(panel);
  }

  #position(panel: HTMLElement) {
    const anchor = this.#options.anchor?.();
    if (!anchor) return;
    if (supportsAnchorPositioning()) {
      this.#unposition = shiftIntoView(panel);
      return;
    }
    void import('./position-fallback.js').then(({ autoPosition }) => {
      if (this.#panel !== panel || this.#unposition) return; // closed or reopened meanwhile
      this.#unposition = autoPosition(anchor, panel, { placement: this.#options.placement });
    });
  }

  /** Removes listeners and state; closes the panel unless the browser already did. */
  #close(restoreFocus: boolean, alreadyClosed = false) {
    const panel = this.#panel!;
    this.#panel = undefined;
    stack.splice(stack.indexOf(this), 1);
    this.#options.internals?.states.delete('open');
    this.#unposition?.();
    this.#unposition = undefined;
    panel.removeEventListener('cancel', this.#onCancel);
    panel.removeEventListener('close', this.#onNativeClose);
    panel.removeEventListener('click', this.#onDialogClick);
    panel.removeEventListener('beforetoggle', this.#onBeforeToggle);
    document.removeEventListener('keydown', this.#onKeydown);

    const active = deepActiveElement();
    const focusWasInside = !active || active === document.body || flatContains(panel, active);
    if (!alreadyClosed) {
      if (isDialog(panel)) panel.close();
      else if (panel.matches(':popover-open')) panel.hidePopover();
    }
    const target = this.#returnFocus;
    this.#returnFocus = undefined;
    if (restoreFocus && focusWasInside && target?.isConnected) target.focus();
  }

  /**
   * The browser closed the panel (light dismiss, native dialog close). Runs before the hide
   * for popovers (`beforetoggle`), so focus is still inside after Escape (it is returned),
   * but already on the clicked element after an outside click (it is left there).
   */
  #dismissed() {
    if (!this.#panel) return;
    this.#close(true, true);
    this.#host.open = false;
    this.#dispatch('ui-close', { source: 'light-dismiss' });
  }

  #onBeforeToggle = (event: Event) => {
    if ((event as ToggleEvent).newState === 'closed') this.#dismissed();
  };

  #onNativeClose = () => this.#dismissed();

  #onCancel = (event: Event) => {
    event.preventDefault(); // our cancelable ui-close decides
    this.requestClose('escape');
  };

  #onDialogClick = (event: MouseEvent) => {
    if (event.target === this.#panel && this.#options.lightDismiss?.()) {
      this.requestClose('backdrop');
    }
  };

  #onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || stack.at(-1) !== this) return;
    event.preventDefault();
    this.requestClose('escape');
  };

  hostConnected(): void {
    this.#sync();
  }

  hostUpdated(): void {
    this.#sync();
  }

  hostDisconnected(): void {
    // Removal hides a popover natively but leaves a dialog's `open` attribute set. Close
    // either way, without events or focus return; reconnecting reopens it if `open` is set.
    if (this.#panel) this.#close(false, !isDialog(this.#panel));
  }
}
