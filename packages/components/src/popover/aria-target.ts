/**
 * Where an overlay puts ARIA about its slotted trigger (TDD §12), shared by `ui-popover`
 * (`aria-expanded`, `aria-haspopup`) and `ui-tooltip` (`aria-description`).
 *
 * @module
 */

/**
 * The element that carries ARIA about a trigger: the trigger itself, or the native control a
 * `ui-*` trigger renders in its own shadow root (`part="control"`, for example the `<button>`
 * of `ui-button`), which is the element that takes focus and that screen readers read. Waits
 * for a custom-element trigger to be defined and rendered. No ID reference is involved, so
 * nothing crosses a shadow boundary; Reference Target will replace this.
 *
 * @param trigger - The slotted trigger.
 * @returns The element to write ARIA attributes on.
 */
export async function ariaTarget(trigger: HTMLElement): Promise<Element> {
  if (trigger.localName.includes('-')) {
    await customElements.whenDefined(trigger.localName);
    await (trigger as { updateComplete?: Promise<unknown> }).updateComplete;
  }
  return trigger.shadowRoot?.querySelector('[part~="control"]') ?? trigger;
}
