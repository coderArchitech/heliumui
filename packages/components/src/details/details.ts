import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './details.styles.js';

/**
 * A disclosure: a summary line that shows or hides more content below it. Built on the native
 * `<details>` and `<summary>`, so it works with find-in-page. Group several in a `ui-accordion`.
 *
 * @tag ui-details
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: block; min-block-size: 40px
 * @slot - The content shown when open.
 * @slot label - Rich summary content. Use the `label` attribute for plain text.
 * @slot suffix - Content at the end of the summary line, such as a badge.
 * @csspart header - The native `<summary>`, the button that opens and closes it.
 * @csspart label - The summary text.
 * @csspart icon - The chevron, which turns when open.
 * @csspart body - The box around the content.
 * @cssprop --ui-details-padding - Space inside the summary and the content. Defaults to `--ui-space-3`.
 * @cssstate open - The content is shown.
 * @fires {CustomEvent<void>} ui-open - The user opened it (click, Enter or Space on the summary). Cancelable: `preventDefault()` keeps it closed. Not fired when `open` is set from code.
 * @fires {CustomEvent<void>} ui-close - The user closed it. Cancelable: `preventDefault()` keeps it open. Not fired when `open` is set from code, or when a `ui-accordion` closes it because another item opened.
 */
export class UiDetails extends UiElement {
  static override styles = [UiElement.baseStyles, styles];
  static override shadowRootOptions: ShadowRootInit = {
    ...UiElement.shadowRootOptions,
    delegatesFocus: true,
  };

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    open: { type: Boolean, reflect: true, useDefault: true },
    disabled: { type: Boolean, reflect: true, useDefault: true },
  };

  /** The summary text, and the accessible name of the summary button. The `label` slot takes rich content. */
  label = '';

  /** Whether the content is shown. Setting it from code fires no event. */
  open = false;

  /** The summary cannot be toggled; it stays focusable and reports `aria-disabled`. */
  disabled = false;

  /** For the `open` custom state. */
  readonly #internals = this.attachInternals();

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.querySelector(':scope > [slot="label"]')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  /** The user activated the summary: ask with a cancelable event, then toggle. */
  #onClick(event: MouseEvent) {
    event.preventDefault(); // the property, not the native toggle, decides
    if (this.disabled) return;
    const open = !this.open;
    if (
      !this.emit(open ? 'ui-open' : 'ui-close', undefined, { cancelable: true }).defaultPrevented
    ) {
      this.open = open;
    }
  }

  /** Find-in-page opens a closed `<details>` itself; follow it (no event: not a click). */
  #onToggle(event: Event) {
    this.open = (event.target as HTMLDetailsElement).open;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (!changed.has('open')) return;
    if (this.open) this.#internals.states.add('open');
    else this.#internals.states.delete('open');
    // A `ui-accordion` parent closes the other items in single mode.
    if (this.open) {
      (this.parentElement as (HTMLElement & { _opened?(item: UiDetails): void }) | null)?._opened?.(
        this,
      );
    }
  }

  override render() {
    return html`<details ?open=${this.open} @toggle=${this.#onToggle}>
      <summary
        part="header"
        aria-disabled=${this.disabled ? 'true' : nothing}
        @click=${this.#onClick}
      >
        <span part="label"><slot name="label">${this.label}</slot></span>
        <slot name="suffix"></slot>
        <svg
          part="icon"
          aria-hidden="true"
          width="1em"
          height="1em"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <div part="body"><slot></slot></div>
    </details>`;
  }
}
