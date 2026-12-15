import { html, isServer, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';

import { iconListeners, iconNode, registered, resolveIcon } from '../icon/registry.js';
import styles from './icon-button.styles.js';

/** Visual weight of an icon button. */
export type IconButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

/** Control size, shared by every sized component. */
export type IconButtonSize = 'sm' | 'md' | 'lg';

/**
 * Keyboard support (APG button pattern). The inner native `<button>` provides it; this map
 * documents it and drives the keyboard test.
 */
export const iconButtonKeyboard = [
  { keys: ['Enter'], action: 'Activate' },
  { keys: [' '], action: 'Activate' },
] as const satisfies KeyboardMap;

/**
 * A square button that shows only an icon, for compact actions such as close, edit or more.
 * `label` is required: it is the button's accessible name.
 *
 * The icon comes from the icon registry by name (`icon`, the same registry and resolver as
 * `ui-icon`), or from the default slot, for example an inline SVG or a `<ui-icon>`.
 *
 * @tag ui-icon-button
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: inline-block; inline-size: var(--ui-control-height-md); block-size: var(--ui-control-height-md)
 * @slot - Icon content, used when `icon` is not set. It is decorative; the name comes from `label`.
 * @slot label - Rich accessible name, visually hidden. Use the `label` attribute for plain text.
 * @csspart control - The native `<button>`.
 * @csspart icon - Wrapper around the icon.
 * @cssprop --ui-icon-button-size - Width and height. Defaults to the size's `--ui-control-height-*`.
 * @cssprop --ui-icon-button-radius - Corner radius. Defaults to `--ui-radius-control`.
 * @cssprop --ui-icon-button-icon-size - Icon size. Defaults to the size's `--ui-icon-size-*`.
 */
export class UiIconButton extends UiElement {
  static override styles = [UiElement.baseStyles, styles];
  static override shadowRootOptions: ShadowRootInit = {
    ...UiElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override properties: PropertyDeclarations = {
    label: { reflect: true },
    icon: { reflect: true },
    variant: { reflect: true },
    size: { reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  /** Accessible name. Required: an icon alone does not name the button. */
  label?: string;

  /** Name of a registered icon (`registerIcons()`), or one the icon resolver can load. */
  icon?: string;

  /** Visual weight. */
  variant: IconButtonVariant = 'ghost';

  /** Control size. */
  size: IconButtonSize = 'md';

  /** Disables the button. */
  disabled = false;

  #svg: SVGSVGElement | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    iconListeners.add(this.#load);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    iconListeners.delete(this.#load);
  }

  protected override firstUpdated(): void {
    if (!this.label && !this.querySelector(':scope > [slot="label"]'))
      this.warn('needs a label: set the label attribute or fill the label slot.');
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!isServer && changed.has('icon')) this.#load();
  }

  /** The registry first, then the resolver (TDD §16), through the shared icon module. */
  #load = () => {
    const name = this.icon;
    const source = name ? registered(name) : undefined;
    const pending = name && source === undefined ? resolveIcon(name) : undefined;
    this.#show(source);
    pending?.then((late) => this.icon === name && this.#show(late));
  };

  #show(source: string | undefined) {
    this.#svg = source === undefined ? null : iconNode(source);
    this.requestUpdate();
  }

  override render() {
    return html`<button part="control" type="button" ?disabled=${this.disabled}>
      <span part="icon" aria-hidden="true">${this.#svg ?? html`<slot></slot>`}</span
      ><span class="label"><slot name="label">${this.label ?? nothing}</slot></span>
    </button>`;
  }
}
