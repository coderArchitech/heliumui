import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';

import { DialogBase } from './dialog-base.js';
import baseStyles from './dialog-base.styles.js';
import styles from './dialog.styles.js';

export type { OverlayCloseDetail } from '@heliumui/core/overlay';

/** Maximum width of the dialog. */
export type DialogSize = 'sm' | 'md' | 'lg';

/**
 * Keyboard support ([APG dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)).
 * Tab and Shift+Tab stay inside the dialog (the browser's modal `<dialog>` makes the rest of
 * the page inert).
 */
export const dialogKeyboard = [
  { keys: ['Escape'], action: 'Close the dialog (cancelable) and return focus to where it was' },
  { keys: ['Tab'], action: 'Move focus to the next control in the dialog' },
] as const satisfies KeyboardMap;

/**
 * A modal dialog: a title, content and actions in a native `<dialog>` in the top layer, which
 * makes the rest of the page inert and locks page scrolling while it is open. Escape, the close
 * button and (with `light-dismiss`) a click on the backdrop close it with a cancelable
 * `ui-close`.
 *
 * Open it by setting `open` or calling `show()`. Focus moves to the element with `autofocus`,
 * else the first focusable element in the content, else the dialog, and returns where it was
 * when the dialog closes. `confirm()` and `alert()` from `@heliumui/ui/dialog` open ready-made
 * dialogs and return a promise.
 *
 * @tag ui-dialog
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr shell
 * @reserve display: none
 * @slot - The content.
 * @slot label - The title, when it needs markup. Use the `label` attribute for plain text.
 * @slot footer - Actions, such as Cancel and Save buttons, at the bottom.
 * @slot live - Reserved: the toast region and the `announce()` live regions move here while the dialog is open, because the page outside a modal dialog is inert. Do not put content here.
 * @csspart panel - The native `<dialog>`.
 * @csspart header - Wrapper around the title and the close button.
 * @csspart label - The title (a heading that names the dialog).
 * @csspart control - The close `<button>`. Not rendered with `alert`.
 * @csspart body - Wrapper around the content; it scrolls when the content is tall.
 * @csspart footer - Wrapper around the footer. Not rendered when the footer slot is empty.
 * @cssprop --ui-dialog-width - Inline size of the dialog. Defaults to `32rem` (`sm` `24rem`, `lg` `48rem`), never wider than the viewport.
 * @cssprop --ui-dialog-padding - Space inside the header, body and footer. Defaults to `--ui-space-inset-lg`.
 * @cssprop --ui-dialog-bg - Background. Defaults to `--ui-color-surface-overlay`.
 * @cssprop --ui-dialog-radius - Corner radius. Defaults to `--ui-radius-surface`.
 * @cssstate open - The dialog is open.
 * @fires {CustomEvent<OverlayCloseDetail>} ui-close - The user is closing the dialog. `detail.source` is `escape`, `close-button`, `backdrop` (with `light-dismiss`) or `light-dismiss` (the browser closed it). Cancelable, except for `light-dismiss`: `preventDefault()` keeps it open. Not fired when `open` is set from code.
 */
export class UiDialog extends DialogBase {
  static override styles = [UiElement.baseStyles, baseStyles, styles];

  static override properties: PropertyDeclarations = {
    size: { reflect: true, useDefault: true },
    alert: { type: Boolean, reflect: true, useDefault: true },
  };

  /** Maximum width: `sm`, `md` (the default) or `lg`. */
  size: DialogSize = 'md';

  /**
   * An alert dialog (`role="alertdialog"`): an urgent message that needs a response, such as a
   * confirmation. It has no close button; Escape still closes it.
   */
  alert = false;

  protected override get closable(): boolean {
    return !this.alert;
  }

  override render() {
    return html`<dialog
      part="panel"
      role=${this.alert ? 'alertdialog' : nothing}
      aria-labelledby=${this.hasLabel ? 'label' : nothing}
      aria-label=${this.fallbackName}
      tabindex="-1"
    >
      ${this.renderContent()}
    </dialog>`;
  }
}
