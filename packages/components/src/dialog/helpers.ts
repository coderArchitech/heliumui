/**
 * `confirm()` and `alert()`: ready-made alert dialogs that return a promise, for the common
 * "Are you sure?" and "Something happened" cases (TDD §11). Exported by `@heliumui/ui/dialog`.
 *
 * They create a `ui-dialog` with `ui-button` actions at the end of `document.body`, so they
 * use the global `ui-` tags (not a scoped registry), and remove it once it closes. The message
 * is set as text, never parsed as markup.
 *
 * @module
 */
import '../button/define.js';
import type { UiButton } from '../button/button.js';
import type { UiDialog } from './dialog.js';

/** Options for {@link alert}. */
export interface AlertDialogOptions {
  /** The title, which names the dialog. */
  label: string;
  /** The message, as plain text. */
  message: string;
  /** Text of the button that closes it. Default `OK`. */
  okLabel?: string;
}

/** Options for {@link confirm}. */
export interface ConfirmDialogOptions {
  /** The title, which names the dialog; usually a question ("Delete 3 files?"). */
  label: string;
  /** The message, as plain text: what happens if the user confirms. */
  message: string;
  /** Text of the button that confirms. Default `OK`; prefer a verb ("Delete"). */
  confirmLabel?: string;
  /** Text of the button that cancels. Default `Cancel`. */
  cancelLabel?: string;
  /** Draws the confirm button as a destructive action (`variant="danger"`). */
  danger?: boolean;
}

type Action = [text: string, result: boolean, variant: string, autofocus: boolean];

async function open(label: string, message: string, actions: Action[]): Promise<boolean> {
  const dialog = document.createElement('ui-dialog') as UiDialog;
  dialog.label = label;
  dialog.alert = true;
  const text = document.createElement('p');
  text.textContent = message;
  text.style.margin = '0';
  dialog.append(text);
  let finish!: (result: boolean) => void;
  const done = new Promise<boolean>((resolve) => {
    finish = (result) => {
      dialog.hide(); // returns focus to where it was
      dialog.remove();
      resolve(result);
    };
  });
  const buttons = actions.map(([content, result, variant, autofocus]) => {
    const button = document.createElement('ui-button') as UiButton;
    button.slot = 'footer';
    button.textContent = content;
    button.setAttribute('variant', variant);
    // The least destructive action takes focus (APG alert dialog).
    button.toggleAttribute('autofocus', autofocus);
    button.addEventListener('click', () => finish(result));
    return button;
  });
  dialog.append(...buttons);
  // Escape (the only other way out) cancels.
  dialog.addEventListener('ui-close', (event) => {
    if (!event.defaultPrevented) finish(false);
  });
  document.body.append(dialog);
  await Promise.all(buttons.map((button) => button.updateComplete));
  dialog.open = true;
  return done;
}

/**
 * Asks the user to confirm an action in an alert dialog with a Cancel and a confirm button.
 * Focus starts on Cancel; Escape cancels.
 *
 * ```ts
 * if (await confirm({ label: 'Delete 3 files?', message: 'You cannot undo this.', confirmLabel: 'Delete', danger: true })) remove();
 * ```
 *
 * @param options - Title, message and button texts.
 * @returns `true` when the user confirmed, `false` when they cancelled.
 */
export function confirm(options: ConfirmDialogOptions): Promise<boolean> {
  return open(options.label, options.message, [
    [options.cancelLabel ?? 'Cancel', false, 'secondary', true],
    [options.confirmLabel ?? 'OK', true, options.danger ? 'danger' : 'primary', false],
  ]);
}

/**
 * Tells the user something that needs acknowledging, in an alert dialog with one button.
 *
 * ```ts
 * await alert({ label: 'Upload failed', message: 'The file is larger than 10 MB.' });
 * ```
 *
 * @param options - Title, message and button text.
 * @returns A promise that resolves when the dialog closes.
 */
export async function alert(options: AlertDialogOptions): Promise<void> {
  await open(options.label, options.message, [[options.okLabel ?? 'OK', true, 'primary', true]]);
}
