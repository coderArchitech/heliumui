import { html, isServer, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './avatar-group.styles.js';

/** Avatar size, shared by every sized component. */
export type AvatarGroupSize = 'sm' | 'md' | 'lg';

/**
 * A row of overlapping avatars, such as the members of a team. With `max` it shows the first
 * `max` avatars and a "+N" count for the rest.
 *
 * Put `ui-avatar` elements (or images of the same size) inside it; the group sets their size
 * through `--ui-avatar-size`. Give each avatar a `label`, and the group a `label` that says
 * what the people have in common ("Project members").
 *
 * @tag ui-avatar-group
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr full
 * @reserve display: inline-flex; block-size: var(--ui-space-8)
 * @slot - The avatars.
 * @csspart count - The "+N" count of avatars beyond `max`. Hidden when all avatars show.
 * @cssprop --ui-avatar-group-overlap - How far each avatar overlaps the one before it. Defaults to a quarter of the avatar size.
 * @cssprop --ui-avatar-group-ring-color - The ring that separates overlapping avatars. Defaults to `--ui-color-surface-default`.
 */
export class UiAvatarGroup extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    max: { type: Number, reflect: true },
    label: { reflect: true },
    size: { reflect: true },
  };

  /** The most avatars to show; the rest are counted as "+N". Unset shows them all. */
  max?: number;

  /** What screen readers hear for the group, for example "Project members". */
  label?: string;

  /** Size of the avatars and the count. */
  size: AvatarGroupSize = 'md';

  #extra = 0;
  #sheet?: CSSStyleSheet;

  protected override willUpdate(): void {
    const { max } = this;
    const shown = max != null && max >= 0 ? Math.floor(max) : Infinity;
    // No light DOM on the server (TDD §18): the overflow count appears after hydration.
    this.#extra = isServer ? 0 : Math.max(0, this.children.length - shown);
  }

  override render() {
    return html`<div role="group" aria-label=${this.label || nothing}>
      <slot @slotchange=${() => this.requestUpdate()}></slot
      ><span part="count" ?hidden=${!this.#extra}><bdo dir="ltr">+${this.#extra}</bdo></span>
    </div>`;
  }

  // Avatars beyond `max` are hidden by a per-instance constructed stylesheet (CSP-safe), so the
  // app's light DOM is never changed. `!important` keeps a page rule such as
  // `ui-avatar { display: inline-block }` from showing them again (RFC-0041).
  protected override updated(): void {
    if (isServer) return;
    const root = this.shadowRoot!;
    if (!this.#sheet) {
      this.#sheet = new CSSStyleSheet();
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, this.#sheet];
    }
    this.#sheet.replaceSync(
      this.#extra
        ? `::slotted(:nth-child(n+${this.children.length - this.#extra + 1})){display:none!important}`
        : '',
    );
  }
}
