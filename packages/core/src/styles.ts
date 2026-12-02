/**
 * Shared style helpers for component styles (TDD §9).
 *
 * @module
 */
import { unsafeCSS, type CSSResult } from 'lit';

/**
 * The library focus ring for `selector`, shown on `:focus-visible` only. Width, colour and
 * offset come from tokens. In forced-colours mode the ring uses the `Highlight` system colour.
 *
 * ```ts
 * export default css`
 *   [part='control'] { … }
 *   ${focusRing('[part="control"]')}
 * `;
 * ```
 *
 * `unsafeCSS` is safe here because `selector` is a compile-time constant in component
 * styles, never user input.
 *
 * @param selector - A selector inside the component's shadow root, for example
 *   `[part="control"]`, or `:host` for a host that takes focus itself.
 */
export const focusRing = (selector: string): CSSResult =>
  unsafeCSS(`
  ${selector}:focus-visible {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: var(--ui-focus-ring-offset);
  }
  @media (forced-colors: active) {
    ${selector}:focus-visible { outline-color: Highlight; }
  }`);
