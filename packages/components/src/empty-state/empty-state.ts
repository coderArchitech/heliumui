import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';

import styles from './empty-state.styles.js';

/** Empty-state size, shared by every sized component. */
export type EmptyStateSize = 'sm' | 'md' | 'lg';

/**
 * What a page, table or panel shows when it has nothing to show yet: an icon or illustration,
 * a title, a short message and the actions that fix it ("Create invoice", "Clear filters").
 * Empty sections are not rendered.
 *
 * For a title that is a heading, slot one (`<h2 slot="label">`); the `label` attribute is
 * plain text. The empty state is not announced when it appears; announce search results in
 * the app if needed.
 *
 * @tag ui-empty-state
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr full
 * @reserve display: flex; flex-direction: column
 * @slot - The message.
 * @slot label - The title, usually a heading. Use the `label` attribute for plain text.
 * @slot icon - An icon or illustration above the title. Decorative unless it has its own name.
 * @slot actions - Buttons or links that resolve the empty state.
 * @csspart icon - Wrapper around the icon. Hidden when empty.
 * @csspart label - Wrapper around the title. Hidden when empty.
 * @csspart body - Wrapper around the message. Hidden when empty.
 * @csspart footer - Wrapper around the actions. Hidden when empty.
 * @cssprop --ui-empty-state-icon-size - Size of an icon in the icon slot. Defaults to `--ui-space-12` (`sm`: `--ui-space-8`, `lg`: `--ui-space-16`).
 * @cssprop --ui-empty-state-icon-color - Colour of the icon. Defaults to `--ui-color-text-muted`.
 * @cssprop --ui-empty-state-max-width - Line length of the title and message. Defaults to `32rem`.
 */
export class UiEmptyState extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    label: { reflect: true },
    size: { reflect: true },
  };

  /** The title as plain text, for example "No invoices yet". */
  label?: string;

  /** `sm` for a table or panel, `md` (default) for a page section, `lg` for a whole page. */
  size: EmptyStateSize = 'md';

  // '[default]' is DEFAULT_SLOT; the literal keeps the constant out of the base runtime (ADR-013).
  readonly #slots = new HasSlotController(this, ['icon', 'label', '[default]', 'actions']);

  override render() {
    const empty = (name: string) => !this.#slots.has(name);
    return html`<div part="icon" ?hidden=${empty('icon')}><slot name="icon"></slot></div>
      <div part="label" ?hidden=${!this.label && empty('label')}>
        <slot name="label">${this.label ?? nothing}</slot>
      </div>
      <div part="body" ?hidden=${empty('[default]')}><slot></slot></div>
      <div part="footer" ?hidden=${empty('actions')}><slot name="actions"></slot></div>`;
  }
}
