import { html, isServer, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';

import { UiStep } from './step.js';
import styles from './stepper.styles.js';

/** Layout of the steps. */
export type StepperOrientation = 'horizontal' | 'vertical';

/** `detail` of `ui-change`. */
export interface StepperChangeDetail {
  /** The `value` of the step the user chose (its index as a string when it has none). */
  value: string;
}

/**
 * Keyboard support: each step the user may go to is a button and an ordinary tab stop (there
 * is no APG stepper pattern; a list of buttons is what screen reader users meet elsewhere).
 */
export const stepperKeyboard = [
  { keys: ['Tab'], action: 'Move to the next step the user may go to' },
  { keys: ['Enter', ' '], action: 'Go to the focused step' },
] as const satisfies KeyboardMap;

/** The key of the step at `index`: its `value`, else its index. */
const keyOf = (step: UiStep, index: number) => step.value || String(index);

/**
 * The steps of a multi-step process (a wizard), with the current one marked and each step's
 * status. The app shows the current step's content and sets each step's `status`. In a
 * `linear` stepper the user may go to a step only when every step before it is complete;
 * otherwise to any enabled step. Every move the user makes fires a cancelable `ui-change`,
 * the hook for validating the current step before leaving it.
 *
 * @tag ui-stepper
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr full
 * @reserve display: block
 * @slot - The `ui-step` elements, in order.
 * @csspart body - The list of steps (`role="list"`).
 * @fires {CustomEvent<StepperChangeDetail>} ui-change - The user chose another step. Cancelable: `preventDefault()` stays on the current step, for example while it has errors. Not fired when `value` is set from code or by `next()` and `previous()`.
 */
export class UiStepper extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    value: { reflect: true, useDefault: true },
    label: { reflect: true, useDefault: true },
    linear: { type: Boolean, reflect: true, useDefault: true },
    orientation: { reflect: true, useDefault: true },
  };

  /**
   * The current step's `value` (its index as a string when it has none). Empty or unknown
   * values make the first step current and are replaced with its value.
   */
  value = '';

  /** Accessible name of the list of steps, for example "Checkout steps". */
  label = '';

  /** The user may go to a step only when every step before it is `complete`. */
  linear = false;

  /** Steps in a row (`horizontal`) or a column (`vertical`). */
  orientation: StepperOrientation = 'horizontal';

  /** The current step, derived from `value` in `willUpdate`. */
  #current: UiStep | undefined;

  /** The `ui-step` children, in order. */
  get steps(): UiStep[] {
    if (isServer) return []; // No light DOM on the server (TDD §18): the client fills it in after hydration.
    return [...this.children].filter((el): el is UiStep => el instanceof UiStep);
  }

  /** The user may go to `steps[index]`. */
  #reachable(steps: UiStep[], index: number) {
    return (
      !steps[index]!.disabled &&
      (!this.linear || steps.slice(0, index).every((step) => step.status === 'complete'))
    );
  }

  /** Moves to the next step the user may go to, without firing `ui-change`. In a `linear` stepper, mark the current step `complete` first. */
  next(): void {
    this.#move(1);
  }

  /** Moves to the previous step the user may go to, without firing `ui-change`. */
  previous(): void {
    this.#move(-1);
  }

  #move(direction: 1 | -1) {
    const steps = this.steps;
    // From `value` rather than `#current`, which is only updated in the next `willUpdate`.
    const from = Math.max(
      0,
      steps.findIndex((step, i) => keyOf(step, i) === this.value),
    );
    for (let i = from + direction; i >= 0 && i < steps.length; i += direction) {
      if (this.#reachable(steps, i)) {
        this.value = keyOf(steps[i]!, i);
        return;
      }
    }
  }

  /** The user chose `step`: fire `ui-change` and go to it unless the event is cancelled. */
  #select(step: UiStep, index: number) {
    if (step === this.#current) return;
    const value = keyOf(step, index);
    if (
      !this.emit<StepperChangeDetail>('ui-change', { value }, { cancelable: true }).defaultPrevented
    ) {
      this.value = value;
    }
  }

  async #onSlotChange() {
    // Steps that are not defined yet (the autoloader, lazy imports) count once they are.
    const pending = [...this.querySelectorAll(':scope > :not(:defined)')].map((el) =>
      customElements.whenDefined(el.localName),
    );
    this.requestUpdate();
    if (pending.length) {
      await Promise.all(pending);
      this.requestUpdate();
    }
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const steps = this.steps;
    const current = steps.find((step, i) => keyOf(step, i) === this.value) ?? steps[0];
    this.#current = current;
    if (current) this.value = keyOf(current, steps.indexOf(current));
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.steps.forEach((step, i, steps) => {
      step._sync({
        number: i + 1,
        current: step === this.#current,
        reachable: this.#reachable(steps, i),
        vertical: this.orientation === 'vertical',
        onSelect: () => this.#select(step, i),
      });
    });
  }

  override render() {
    return html`<div part="body" role="list" aria-label=${this.label || nothing}>
      <slot @slotchange=${this.#onSlotChange}></slot>
    </div>`;
  }
}
