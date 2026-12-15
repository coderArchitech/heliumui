import { html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';

import { UiDetails } from '../details/details.js';
import styles from './accordion.styles.js';

/**
 * Keyboard support (APG accordion pattern). Every summary is in the tab order; the arrow keys,
 * Home and End are the optional shortcuts between summaries. Disabled items are skipped.
 */
export const accordionKeyboard = [
  { keys: ['Enter', ' '], action: 'Open or close the focused item' },
  { keys: ['ArrowDown'], action: 'Focus the next summary, wrapping' },
  { keys: ['ArrowUp'], action: 'Focus the previous summary, wrapping' },
  { keys: ['Home'], action: 'Focus the first summary' },
  { keys: ['End'], action: 'Focus the last summary' },
] as const satisfies KeyboardMap;

const steps: Record<string, number> = {
  ArrowDown: 1,
  ArrowUp: -1,
  Home: -Infinity,
  End: Infinity,
};

/**
 * A stack of `ui-details` items, separated by lines. By default opening one closes the others;
 * `multiple` lets several stay open. The arrow keys move between the summaries.
 *
 * @tag ui-accordion
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: block
 * @slot - The `ui-details` items.
 * @cssprop --ui-accordion-border-color - Colour of the lines between and around the items. Defaults to `--ui-color-border-subtle`.
 */
export class UiAccordion extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    multiple: { type: Boolean, reflect: true, useDefault: true },
  };

  /** Several items may be open at once. Without it, opening an item closes the others. */
  multiple = false;

  /** The `ui-details` children, in order. */
  get items(): UiDetails[] {
    return [...this.children].filter((el): el is UiDetails => el instanceof UiDetails);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKeydown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('keydown', this.#onKeydown);
  }

  /**
   * An item opened (by the user or from code): in single mode, close the others. They fire no
   * `ui-close`, which is for the user closing an item.
   *
   * @internal
   */
  _opened(item: UiDetails): void {
    if (this.multiple) return;
    for (const other of this.items) if (other !== item) other.open = false;
  }

  #onKeydown = (event: KeyboardEvent) => {
    const step = steps[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    const items = this.items;
    const from = items.findIndex((item) => item.matches(':focus-within'));
    if (from < 0) return; // focus is in an item's content, not on a summary
    if (!event.composedPath().some((node) => (node as Element).localName === 'summary')) return;
    const enabled = items.filter((item, i) => i === from || !item.disabled);
    let index = enabled.indexOf(items[from]!);
    const last = enabled.length - 1;
    index =
      step === -Infinity
        ? 0
        : step === Infinity
          ? last
          : (index + step + enabled.length) % enabled.length;
    event.preventDefault();
    enabled[index]!.focus();
  };

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    // Turning `multiple` off keeps only the first open item.
    if (changed.has('multiple') && !this.multiple) {
      const open = this.items.find((item) => item.open);
      if (open) this._opened(open);
    }
  }

  override render() {
    return html`<slot @slotchange=${() => this.requestUpdate('multiple', true)}></slot>`;
  }
}
