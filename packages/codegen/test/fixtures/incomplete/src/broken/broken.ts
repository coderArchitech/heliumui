import { html } from 'lit';
import { property } from 'lit/decorators.js';
import { FormAssociated, UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';

const KEY = 'Enter';

export const brokenKeyboard = [{ keys: [KEY], action: 'Submit' }] as const satisfies KeyboardMap;

/**
 * @tag ui-broken
 * @status alpha
 * @since next
 * @size huge
 * @ssr sometimes
 * @reserve width: 10rem
 * @slot footer
 * @csspart control
 * @cssprop --broken-gap - Wrong prefix.
 * @cssstate open
 * @fires opened - Not ui- prefixed.
 */
export class UiBroken extends FormAssociated(UiElement) {
  @property() undocumented = '';

  /** Fine. */
  @property() documented = '';

  focusFirst() {}

  override render() {
    return html``;
  }
}
