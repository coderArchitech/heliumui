import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';

import styles from './step.styles.js';

/** The app's verdict on a step. */
export type StepStatus = 'incomplete' | 'complete' | 'error';

/** What `ui-stepper` tells a step about its place in the process. */
export interface StepState {
  /** The step's number, from 1. */
  number: number;
  /** The step is the current one. */
  current: boolean;
  /** The user may go to the step (it is enabled and, in a linear stepper, every step before it is complete). */
  reachable: boolean;
  /** The stepper lays its steps out in a column. */
  vertical: boolean;
  /** Called when the user activates the step. */
  onSelect: () => void;
}

/** Inline glyphs, so the stepper adds no icons to the shared runtime. */
const check = html`<svg
  viewBox="0 0 16 16"
  width="1em"
  height="1em"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
>
  <path d="m3.5 8.5 3 3 6-7" />
</svg>`;

/**
 * One step of a `ui-stepper`: a button with the step's number (a check mark when it is
 * complete, an exclamation mark when it has an error), its name and an optional description.
 * The app sets `status`; the stepper marks the current step and works out which the user may
 * go to.
 *
 * @tag ui-step
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr full
 * @reserve display: flex
 * @slot - The step's name.
 * @slot description - Text under the name, such as "Optional" or "2 fields need attention". Say a step's `status` here: the indicator alone is not announced.
 * @csspart control - The native `<button>` that goes to the step.
 * @csspart indicator - The circle with the number, check mark or exclamation mark.
 * @csspart label - Wrapper around the name.
 * @csspart description - Wrapper around the description.
 * @csspart connector - The line to the next step. Hidden on the last step.
 * @cssstate current - The step is the current one.
 * @cssstate vertical - The stepper lays its steps out in a column.
 */
export class UiStep extends UiElement {
  static override styles = [UiElement.baseStyles, styles];
  static override shadowRootOptions: ShadowRootInit = {
    ...UiElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override properties: PropertyDeclarations = {
    value: { reflect: true, useDefault: true },
    status: { reflect: true, useDefault: true },
    description: { reflect: true, useDefault: true },
    disabled: { type: Boolean, reflect: true, useDefault: true },
  };

  /**
   * Identifies the step in the stepper's `value` and `ui-change`. Without one, the step is
   * identified by its index (`'0'`, `'1'`, …).
   */
  value = '';

  /**
   * `complete` shows a check mark and, in a linear stepper, lets the user go on to the next
   * step; `error` shows an exclamation mark. Say it in the description too.
   */
  status: StepStatus = 'incomplete';

  /** Text under the name. The `description` slot replaces it. */
  description = '';

  /** The user cannot go to the step. */
  disabled = false;

  readonly #internals = this.attachInternals();
  readonly #slots = new HasSlotController(this, ['description']);
  #state: StepState = {
    number: 1,
    current: false,
    reachable: true,
    vertical: false,
    onSelect: () => {},
  };

  override connectedCallback(): void {
    super.connectedCallback();
    // Composite with light-DOM items (TDD §12): the role lives on the host, as an attribute,
    // as for `ui-radio` (RFC-0020).
    if (!this.hasAttribute('role')) this.setAttribute('role', 'listitem');
  }

  /**
   * Sets the step's place in the process; `ui-stepper` calls it.
   *
   * @internal
   */
  _sync(state: StepState): void {
    this.#state = state;
    for (const name of ['current', 'vertical'] as const) {
      if (state[name]) this.#internals.states.add(name);
      else this.#internals.states.delete(name);
    }
    this.requestUpdate();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (
      changed.has('status') &&
      this.status !== 'incomplete' &&
      !this.description &&
      !this.#slots.has('description')
    ) {
      this.warn(`has status "${this.status}" but no description that says so.`);
    }
    // Tell the stepper that its value or reachable steps may have changed.
    if (changed.has('value') || changed.has('status') || changed.has('disabled')) {
      (this.parentElement as UiElement | null)?.requestUpdate?.();
    }
  }

  override render() {
    const { number, current, reachable, onSelect } = this.#state;
    const hasDescription = !!this.description || this.#slots.has('description');
    return html`<button
        part="control"
        type="button"
        aria-current=${current ? 'step' : nothing}
        ?disabled=${this.disabled || !reachable}
        @click=${onSelect}
      >
        <span part="indicator" aria-hidden="true"
          >${this.status === 'complete' ? check : this.status === 'error' ? '!' : number}</span
        ><span class="text"
          ><span part="label"><slot></slot></span
          ><span part="description" ?hidden=${!hasDescription}
            ><slot name="description">${this.description}</slot></span
          ></span
        >
      </button>
      <span part="connector" aria-hidden="true"></span>`;
  }
}
