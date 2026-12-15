import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './badge.styles.js';

/** Status colour of a badge. */
export type BadgeVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/** Badge size, shared by every sized component. */
export type BadgeSize = 'sm' | 'md' | 'lg';

/**
 * A small status or count marker: short text ("Draft", "Overdue"), a number (`count`, capped
 * at `max` as "99+") or a dot (`dot`). It is static text, not a control.
 *
 * `label` replaces what screen readers hear ("3 unread messages" for a count of 3); the
 * visual content is then hidden from them. A `dot` has no text, so it needs `label`.
 *
 * @tag ui-badge
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: inline-flex
 * @slot - The badge text. Ignored with `count` or `dot`.
 * @cssprop --ui-badge-bg - Background. Defaults to the variant's `--ui-color-feedback-*-bg` (neutral: `--ui-color-surface-sunken`).
 * @cssprop --ui-badge-color - Text and dot colour. Defaults to the variant's `--ui-color-feedback-*-fg` (neutral: `--ui-color-text-default`).
 * @cssprop --ui-badge-border-color - Border colour. Defaults to the variant's `--ui-color-feedback-*-border` (neutral: `--ui-color-border-subtle`).
 * @cssprop --ui-badge-radius - Corner radius. Defaults to `--ui-radius-full`.
 */
export class UiBadge extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    variant: { reflect: true },
    size: { reflect: true },
    count: { type: Number, reflect: true },
    max: { type: Number, reflect: true },
    dot: { type: Boolean, reflect: true },
    label: { reflect: true },
  };

  /** Status colour. */
  variant: BadgeVariant = 'neutral';

  /** Badge size. */
  size: BadgeSize = 'md';

  /** A number to show instead of the slotted text. Values above `max` show as `max+`. */
  count?: number;

  /** The largest `count` shown as is. */
  max = 99;

  /** Shows only a coloured dot. Set `label` to say what it means. */
  dot = false;

  /** What screen readers hear instead of the visual content, for example "3 unread messages". */
  label?: string;

  protected override firstUpdated(): void {
    if (this.dot && !this.label) this.warn('with dot needs a label to say what it means.');
  }

  override render() {
    const { count, max, label } = this;
    const content = this.dot
      ? nothing
      : count == null || Number.isNaN(count)
        ? html`<slot></slot>`
        : count > max
          ? `${max}+`
          : `${count}`;
    return html`<span aria-hidden=${label ? 'true' : nothing}>${content}</span>${
        label ? html`<span class="vh">${label}</span>` : nothing
      }`;
  }
}
