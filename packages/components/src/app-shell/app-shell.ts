import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';

import styles from './app-shell.styles.js';

/**
 * Keyboard support. Below the collapse width (48rem of the shell's own width) the navigation
 * is a disclosure behind a button in the header.
 */
export const appShellKeyboard = [
  {
    keys: ['Tab'],
    action:
      'Move through the skip link (first, shown while focused), the navigation button, then the header, navigation and main content',
  },
  { keys: ['Enter'], action: 'On the skip link: move focus to the main region' },
  {
    keys: ['Enter', ' '],
    action: 'On the navigation button (narrow layout): show or hide the navigation',
  },
  {
    keys: ['Escape'],
    action:
      'In the shown navigation (narrow layout): hide it and return focus to the navigation button',
  },
] as const satisfies KeyboardMap;

/**
 * The page frame of an application: a header, a side navigation, the main content and a
 * footer, each in its landmark (`banner`, `navigation`, `main`, `contentinfo`), with a skip
 * link to the main content. When the shell is narrower than 48rem, the navigation collapses
 * behind a button in the header and shows above the main content when opened.
 *
 * Put plain content in the slots, not `<header>`, `<nav>`, `<main>` or `<footer>`
 * elements: the shell already renders the landmarks.
 *
 * @tag ui-app-shell
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr full
 * @reserve display: block
 * @slot - The main content, in the `main` landmark.
 * @slot header - Header content, in the `banner` landmark: product name, search, account menu.
 * @slot nav - Side navigation content, in a `navigation` landmark named by `nav-label`.
 * @slot footer - Footer content, in the `contentinfo` landmark. Not rendered when empty.
 * @csspart header - The `<header>`.
 * @csspart nav - The `<nav>`.
 * @csspart body - The `<main>`.
 * @csspart footer - The `<footer>`.
 * @csspart control - The button that shows and hides the navigation in the narrow layout.
 * @cssprop --ui-app-shell-nav-width - Width of the side navigation. Defaults to `16rem`.
 * @cssprop --ui-app-shell-min-height - Minimum block size of the shell. Defaults to `100dvh`.
 * @cssstate nav-open - The navigation is shown in the narrow layout.
 * @fires {CustomEvent<void>} ui-open - The user showed the navigation (narrow layout). Cancelable. Not fired when `navOpen` is set from code.
 * @fires {CustomEvent<void>} ui-close - The user hid the navigation (button or Escape). Cancelable. Not fired when `navOpen` is set from code.
 */
export class UiAppShell extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    navLabel: { attribute: 'nav-label', reflect: true, useDefault: true },
    skipLabel: { attribute: 'skip-label', reflect: true, useDefault: true },
    navOpen: { attribute: 'nav-open', type: Boolean, reflect: true, useDefault: true },
  };

  /**
   * Accessible name of the navigation landmark and of the button that shows it, for example
   * "Main". Needed when the `nav` slot has content.
   */
  navLabel = '';

  /**
   * Text of the skip link, for example "Skip to main content". The skip link is rendered only
   * when this is set.
   */
  skipLabel = '';

  /** Whether the navigation is shown in the narrow layout. It is always shown in the wide layout. */
  navOpen = false;

  readonly #internals = this.attachInternals();
  readonly #slots = new HasSlotController(this, ['header', 'nav', 'footer']);
  /** The missing `nav-label` warning was logged. */
  #warned = false;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKeydown);
    if (!this.skipLabel) {
      this.warn('has no skip link: set `skip-label`, for example "Skip to main content".');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('keydown', this.#onKeydown);
  }

  #part(name: string) {
    return this.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`) ?? null;
  }

  /** Shows or hides the navigation as a user action: a cancelable `ui-open`/`ui-close`. */
  #setOpen(open: boolean) {
    if (this.emit(open ? 'ui-open' : 'ui-close', undefined, { cancelable: true }).defaultPrevented)
      return;
    this.navOpen = open;
  }

  #onSkip = (event: MouseEvent) => {
    event.preventDefault();
    this.#part('body')?.focus();
  };

  #onToggle = () => this.#setOpen(!this.navOpen);

  #onKeydown = (event: KeyboardEvent) => {
    const nav = this.#part('nav');
    const toggle = this.#part('control');
    if (
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      !this.navOpen ||
      !nav ||
      !toggle?.checkVisibility() ||
      !event.composedPath().includes(nav)
    ) {
      return;
    }
    event.preventDefault();
    this.#setOpen(false);
    if (!this.navOpen) toggle.focus();
  };

  protected override updated(): void {
    if (!this.#warned && this.#slots.has('nav') && !this.navLabel) {
      this.#warned = true;
      this.warn('has navigation but no `nav-label` to name it and its button.');
    }
    if (this.navOpen) this.#internals.states.add('nav-open');
    else this.#internals.states.delete('nav-open');
  }

  override render() {
    const nav = this.#slots.has('nav');
    return html`${
        this.skipLabel
          ? html`<a class="skip" href="#main" @click=${this.#onSkip}>${this.skipLabel}</a>`
          : nothing
      }
      <div class="shell" ?data-nav=${nav}>
        <header part="header" ?hidden=${!nav && !this.#slots.has('header')}>
          ${
            nav
              ? html`<button
                  part="control"
                  type="button"
                  aria-label=${this.navLabel || nothing}
                  aria-expanded=${String(this.navOpen)}
                  aria-controls="nav"
                  @click=${this.#onToggle}
                >
                  <svg
                    aria-hidden="true"
                    width="1em"
                    height="1em"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                  >
                    <path d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>`
              : nothing
          }<slot name="header"></slot>
        </header>
        <nav part="nav" id="nav" aria-label=${this.navLabel || nothing} ?hidden=${!nav}>
          <slot name="nav"></slot>
        </nav>
        <main part="body" id="main" tabindex="-1"><slot></slot></main>
        <footer part="footer" ?hidden=${!this.#slots.has('footer')}>
          <slot name="footer"></slot>
        </footer>
      </div>`;
  }
}
