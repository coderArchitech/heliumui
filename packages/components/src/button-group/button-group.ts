import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import {
  RovingTabindexController,
  type RovingTabindexOptions,
} from '@heliumui/core/roving-tabindex';

import styles from './button-group.styles.js';

/** Direction the buttons are attached in. */
export type ButtonGroupOrientation = 'horizontal' | 'vertical';

/**
 * Keyboard support with `roving` (APG toolbar pattern): one tab stop, arrows move focus between
 * the buttons. ArrowLeft and ArrowRight swap in right-to-left text. Disabled buttons are
 * skipped. Without `roving`, every button is its own tab stop and no keys are added.
 */
export const buttonGroupKeyboard = [
  {
    keys: ['Tab'],
    action: 'With roving: move focus into the group (to the last focused button), then out',
  },
  {
    keys: ['ArrowRight'],
    action: 'With roving, horizontal: focus the next button (previous in RTL); wraps',
  },
  {
    keys: ['ArrowLeft'],
    action: 'With roving, horizontal: focus the previous button (next in RTL); wraps',
  },
  { keys: ['ArrowDown'], action: 'With roving, vertical: focus the next button; wraps' },
  { keys: ['ArrowUp'], action: 'With roving, vertical: focus the previous button; wraps' },
  { keys: ['Home'], action: 'With roving: focus the first button' },
  { keys: ['End'], action: 'With roving: focus the last button' },
] as const satisfies KeyboardMap;

/**
 * Attaches related buttons into one visual unit, with an optional single tab stop and arrow-key
 * focus (`roving`). The buttons are the app's own `ui-button`, `ui-icon-button` or native
 * buttons; the group fires no events.
 *
 * @tag ui-button-group
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @priority P1
 * @reserve display: inline-flex
 * @slot - The buttons, in order. A `ui-menu` or `ui-tooltip` around a button is fine; with `roving`, put only buttons here.
 * @csspart body - The box around the buttons (role `group`, or `toolbar` with `roving`).
 * @cssprop --ui-button-group-radius - Outer corner radius of the group. Defaults to `--ui-radius-control`.
 */
export class UiButtonGroup extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    orientation: { reflect: true, useDefault: true },
    roving: { type: Boolean, reflect: true, useDefault: true },
  };

  /** Accessible name of the group, for example "Text formatting". Not shown. */
  label = '';

  /** Attach the buttons in a row (`horizontal`) or a column (`vertical`). */
  orientation: ButtonGroupOrientation = 'horizontal';

  /**
   * Makes the group one tab stop, with the arrow keys moving between the buttons (APG toolbar).
   * The group then has the `toolbar` role.
   */
  roving = false;

  readonly #options: RovingTabindexOptions = { items: () => this.buttons };
  /** Created when `roving` is first set. */
  #roving?: RovingTabindexController;

  /** The buttons: the group's element children, hidden ones left out. */
  get buttons(): HTMLElement[] {
    return [...this.children].filter((el): el is HTMLElement => !(el as HTMLElement).hidden);
  }

  protected override willUpdate(changed: PropertyValues): void {
    this.#options.orientation = this.orientation === 'vertical' ? 'vertical' : 'horizontal';
    if (!changed.has('roving')) return;
    if (this.roving) {
      if (this.#roving) this.addController(this.#roving);
      else this.#roving = new RovingTabindexController(this, this.#options);
    } else if (this.#roving) {
      // removeController() does not call hostDisconnected(), which removes the key listeners.
      this.removeController(this.#roving);
      this.#roving.hostDisconnected();
      for (const button of this.buttons) button.removeAttribute('tabindex');
    }
  }

  override render() {
    return html`<div
      part="body"
      role=${this.roving ? 'toolbar' : 'group'}
      aria-label=${this.label || nothing}
      aria-orientation=${this.roving ? this.orientation : nothing}
    >
      <slot @slotchange=${() => this.requestUpdate()}></slot>
    </div>`;
  }
}
