import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './avatar.styles.js';

/** Avatar size, shared by every sized component. */
export type AvatarSize = 'sm' | 'md' | 'lg';

/** Outline of an avatar. */
export type AvatarShape = 'circle' | 'square';

/**
 * Initials from a name: the first letter of the first and the last word ("Ada Lovelace" → "AL",
 * "Grace" → "G"), upper-cased. Letters are whole code points, so emoji and astral scripts stay
 * intact.
 *
 * @param name - A person's or an organisation's name.
 */
export const initialsOf = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = (word?: string) => (word ? [...word][0]! : '');
  return (first(words[0]) + (words.length > 1 ? first(words.at(-1)) : '')).toUpperCase();
};

/**
 * A picture of a person or an organisation: an image (`src`), else initials (from `initials`
 * or `label`), else the `icon` slot, else a generic person glyph (`initials=""` skips the
 * initials). An image that fails to load falls back the same way.
 *
 * `label` is the name screen readers hear, as an image ("Ada Lovelace"). Without it the avatar
 * is decorative and hidden from them, which suits an avatar next to the visible name.
 *
 * @tag ui-avatar
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr full
 * @reserve display: inline-flex; inline-size: var(--ui-space-8); block-size: var(--ui-space-8)
 * @slot icon - A fallback icon shown when there is no image and no initials. Defaults to a person glyph.
 * @csspart icon - Wrapper around the fallback icon.
 * @cssprop --ui-avatar-size - Width and height; overrides `size`. Defaults to `--ui-space-6`, `-8` or `-12`.
 * @cssprop --ui-avatar-bg - Background behind initials and icons. Defaults to `--ui-color-selection-bg`.
 * @cssprop --ui-avatar-color - Initials and icon colour. Defaults to `--ui-color-selection-fg`.
 * @cssprop --ui-avatar-radius - Corner radius. Defaults to `--ui-radius-full` (circle) or `--ui-radius-md` (square).
 */
export class UiAvatar extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    src: { reflect: true },
    label: { reflect: true },
    initials: { reflect: true },
    size: { reflect: true },
    shape: { reflect: true },
  };

  /** Image URL. If it fails to load, the avatar shows the initials or the icon instead. */
  src?: string;

  /** The name screen readers hear, also the source of the initials. Leave it unset for a decorative avatar. */
  label?: string;

  /**
   * Initials to show instead of the ones taken from `label`, for example "AL". An empty string
   * shows the icon instead of initials.
   */
  initials?: string;

  /** Avatar size. */
  size: AvatarSize = 'md';

  /** Outline: a circle for people, a rounded square for organisations and teams. */
  shape: AvatarShape = 'circle';

  #failed = false;

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('src')) this.#failed = false;
  }

  #onError = () => {
    this.#failed = true;
    this.requestUpdate();
  };

  override render() {
    const { label, src } = this;
    const initials = (this.initials ?? initialsOf(label ?? '')).trim();
    const content =
      src && !this.#failed
        ? html`<img src=${src} alt="" @error=${this.#onError} />`
        : initials
          ? html`<span class="initials">${initials}</span>`
          : html`<span part="icon"
              ><slot name="icon"
                ><svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21a8 8 0 0 1 16 0z" /></svg></slot
            ></span>`;
    return html`<span
      class="f"
      role=${label ? 'img' : nothing}
      aria-label=${label || nothing}
      aria-hidden=${label ? nothing : 'true'}
      >${content}</span
    >`;
  }
}
