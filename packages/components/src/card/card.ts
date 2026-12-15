import { html, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';

import styles from './card.styles.js';

/**
 * A surface that groups related content: optional media at the top, a header, a body and a
 * footer. Empty sections are not rendered.
 *
 * With `href` the whole card is a link (the "block link" pattern): the header content
 * becomes a native link that names it, and a click anywhere on the card follows the link.
 * Put other controls in the footer, which stays clickable on its own.
 *
 * @tag ui-card
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: flex; flex-direction: column
 * @slot - The body content.
 * @slot media - An image or video shown edge to edge at the top.
 * @slot header - The title, usually a heading. Names the link of a card with `href`.
 * @slot footer - Actions and meta information at the bottom. Stays clickable in a card with `href`.
 * @csspart header - Wrapper around the header. Hidden when empty.
 * @csspart body - Wrapper around the body. Hidden when empty.
 * @csspart footer - Wrapper around the footer. Hidden when empty.
 * @csspart control - The native link of a card with `href`, around the header content.
 * @cssprop --ui-card-bg - Background. Defaults to `--ui-color-surface-raised`.
 * @cssprop --ui-card-border-color - Border colour. Defaults to `--ui-color-border-subtle`.
 * @cssprop --ui-card-radius - Corner radius. Defaults to `--ui-radius-surface`.
 * @cssprop --ui-card-padding - Space inside each section. Defaults to `--ui-space-inset-md`.
 * @cssprop --ui-card-shadow - Shadow. Defaults to `--ui-elevation-1`; a card with `href` uses `--ui-elevation-2` on hover.
 */
export class UiCard extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    href: { reflect: true },
  };

  /** Makes the whole card a link to this URL, named by the header content. */
  href?: string;

  // '[default]' is DEFAULT_SLOT; the literal keeps the constant out of the base runtime (ADR-013).
  readonly #slots = new HasSlotController(this, ['media', 'header', '[default]', 'footer']);

  protected override firstUpdated(): void {
    if (this.href && !this.#slots.has('header')) {
      this.warn('with href needs header content to name the link.');
    }
  }

  override render() {
    const empty = (name: string) => !this.#slots.has(name);
    const header = html`<slot name="header"></slot>`;
    return html`<div class="media" ?hidden=${empty('media')}><slot name="media"></slot></div>
      <div part="header" ?hidden=${empty('header')}>
        ${this.href ? html`<a part="control" href=${this.href}>${header}</a>` : header}
      </div>
      <div part="body" ?hidden=${empty('[default]')}><slot></slot></div>
      <div part="footer" ?hidden=${empty('footer')}><slot name="footer"></slot></div>`;
  }
}
