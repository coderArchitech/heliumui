import { html, isServer, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';

import { iconListeners, iconNode, loadIcon, registered, resolveIcon } from './registry.js';
import styles from './icon.styles.js';

export { registerIcons, setIconResolver, type IconResolver } from './registry.js';
export { ICON_POLICY } from './sanitize.js';

/**
 * Shows an SVG icon by name from the icon registry, or from a URL. Decorative by default;
 * set `label` when the icon carries meaning on its own.
 *
 * Register icons once with `registerIcons({ save, mail })` (for example from
 * `@heliumui/icons`), or set a loader with `setIconResolver()`. Every SVG is sanitised and
 * parsed once, through the `heliumui-icons` Trusted Types policy.
 *
 * @tag ui-icon
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: inline-block; inline-size: var(--ui-icon-size, 1em); block-size: var(--ui-icon-size, 1em)
 * @cssprop --ui-icon-size - Width and height. Defaults to `1em`, so the icon follows `font-size`.
 */
export class UiIcon extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    name: { reflect: true },
    label: { reflect: true },
    src: { reflect: true },
  };

  /** Name of a registered icon, or one the icon resolver can load. */
  name?: string;

  /**
   * Accessible name. With a label the icon is an image (`role="img"`); without one it is
   * decorative and hidden from assistive technology.
   */
  label?: string;

  /**
   * URL of an SVG file to load instead of `name`. The response is sanitised before it
   * renders. Same-origin or CORS-enabled URLs only.
   */
  src?: string;

  /** Markup currently shown, so repeated resolutions of the same string do nothing. */
  #source?: string;
  #svg: SVGSVGElement | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    iconListeners.add(this.#load);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    iconListeners.delete(this.#load);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // Server rendering has no DOMParser: the wrapper renders empty and the icon loads on hydration.
    if (!isServer && (changed.has('name') || changed.has('src'))) this.#load();
  }

  /** Resolves `src` or `name`: registry first, then the resolver (TDD §16). */
  #load = () => {
    const { name, src } = this;
    const sync = src || !name ? undefined : registered(name);
    if (sync !== undefined || (!src && !name)) return this.#show(sync);
    const pending = src ? loadIcon(src) : resolveIcon(name!);
    if (!pending) return this.#missing();
    pending.then((source) => {
      if (this.src !== src || this.name !== name) return;
      if (source === undefined) this.#missing();
      else this.#show(source);
    });
  };

  #missing() {
    this.#show(undefined);
    this.warn(`icon "${this.src || this.name}" not found.`);
  }

  #show(source: string | undefined) {
    if (source === this.#source) return;
    this.#source = source;
    this.#svg = source === undefined ? null : iconNode(source);
    if (source !== undefined && !this.#svg)
      this.warn(`icon "${this.src || this.name}" is not valid SVG.`);
    this.requestUpdate();
  }

  // Semantics live in the shadow root (TDD §12): a labelled wrapper is an image, an
  // unlabelled one is hidden. The SVG itself is always aria-hidden.
  override render() {
    const svg = this.#svg ?? nothing;
    return this.label
      ? html`<span role="img" aria-label=${this.label}>${svg}</span>`
      : html`<span aria-hidden="true">${svg}</span>`;
  }
}
