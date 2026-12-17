/**
 * `UiElement`, the thin base class every `ui-*` component extends (TDD §7).
 *
 * @module
 */
import { LitElement, css, type CSSResultGroup } from 'lit';
import { DEV } from '#env';

/** Package version, replaced at build time from `package.json` (TDD §24 "Version stamping"). */
declare const __VERSION__: string;

/**
 * Base class for every `ui-*` component.
 *
 * It deliberately holds only what every component needs: shared host styles, an event
 * helper, a dev-only warning helper and the library version. Anything only some components
 * need is a controller or mixin, so it is not paid for by every component (TDD §7).
 *
 * Subclasses put {@link UiElement.baseStyles} first in their own `styles`:
 *
 * ```ts
 * static styles = [UiElement.baseStyles, styles];
 * ```
 */
export abstract class UiElement extends LitElement {
  /**
   * Version of `@heliumui/core` that built this class. `define()` records it in the global
   * version registry so two loaded copies of the library can be told apart (TDD §13).
   */
  static readonly version: string = __VERSION__;

  /**
   * Shared host rules every component gets first: border-box sizing and a `hidden`
   * attribute that always wins over the component's own `display`. The `!important` here is
   * the one TDD §9 allows.
   */
  static baseStyles: CSSResultGroup = css`
    :host {
      box-sizing: border-box;
    }

    :host([hidden]) {
      display: none !important;
    }

    *,
    *::before,
    *::after {
      box-sizing: inherit;
    }
  `;

  /**
   * Dispatches a bubbling, composed, non-cancelable `CustomEvent` from the host and returns
   * it, so callers that pass `{ cancelable: true }` can check `defaultPrevented`.
   *
   * Call it only in response to user interaction, never when a property is set from code.
   * Custom event names use the `ui-` prefix; form controls use the native `input`/`change`.
   *
   * @param type - Event name, for example `ui-open`.
   * @param detail - Optional payload, exposed as `event.detail`.
   * @param init - Overrides for `bubbles`, `composed` and `cancelable`.
   * @returns The dispatched event.
   */
  protected emit<T = undefined>(
    type: string,
    detail?: T,
    init: Omit<CustomEventInit<T>, 'detail'> = {},
  ): CustomEvent<T> {
    const event = new CustomEvent<T>(type, {
      bubbles: true,
      composed: true,
      ...init, // `cancelable` is false unless `init` sets it
      detail: detail as T,
    });
    this.dispatchEvent(event);
    return event;
  }

  /**
   * Logs `<tag-name> message` with `console.warn` in development builds. Production builds
   * resolve `DEV` to `false`, so the call does nothing and minifiers remove the body.
   *
   * @param message - What is wrong and how to fix it.
   */
  protected warn(message: string): void {
    if (DEV) console.warn(`<${this.localName}> ${message}`);
  }
}
