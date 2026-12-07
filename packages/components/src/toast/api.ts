/**
 * `toast()`: shows a notification in the page's toast region (TDD §11). Exported by
 * `@heliumui/ui/toast`.
 *
 * The first call creates one `ui-toast-region` at the end of `document.body` (or in the open
 * modal dialog, see `ui-toast-region`), using the global `ui-` tags. Text is set as text, never
 * parsed as markup.
 *
 * @module
 */
import '../button/define.js';
import { placeInModal } from '@heliumui/core/modal';
import type { UiButton } from '../button/button.js';
import type { ToastVariant, UiToast } from './toast.js';
import type { UiToastRegion } from './toast-region.js';

/** Options for {@link toast}. */
export interface ToastOptions {
  /** The message, as plain text. */
  message: string;
  /** A title above the message. */
  label?: string;
  /** `info` (the default), `success`, `warning` or `danger`. */
  variant?: ToastVariant;
  /** Milliseconds before it closes itself; `0` keeps it until closed. Default `5000`. Ignored with an `action`. */
  duration?: number;
  /** One action button ("Undo"). The toast then stays until the user closes it or uses the action. */
  action?: {
    /** Button text. */
    label: string;
    /** Called when the button is pressed, before the toast closes. */
    onClick: () => void;
  };
}

/** What {@link toast} returns. */
export interface ToastHandle {
  /** The `ui-toast` element. */
  element: UiToast;
  /** Closes the toast now (no `ui-close` event). */
  dismiss(): void;
  /** Resolves once the toast is closed. */
  closed: Promise<void>;
}

let region: UiToastRegion | undefined;

/**
 * Shows a short notification in the bottom inline-end corner, announced to screen readers
 * without moving focus. At most three show at once; later ones wait their turn.
 *
 * ```ts
 * toast('Message sent');
 * const { closed } = toast({ message: 'File deleted', action: { label: 'Undo', onClick: restore } });
 * ```
 *
 * @param options - The message as a string, or the full options.
 * @returns The toast element, a `dismiss()` function and a `closed` promise.
 */
export function toast(options: ToastOptions | string): ToastHandle {
  const { message, label, variant, duration, action } =
    typeof options === 'string' ? ({ message: options } as ToastOptions) : options;
  if (!region) region = document.createElement('ui-toast-region');
  if (!region.isConnected) placeInModal(region);
  const element = document.createElement('ui-toast');
  element.textContent = message;
  if (label) element.label = label;
  if (variant) element.variant = variant;
  if (duration !== undefined) element.duration = duration;
  if (action) {
    const button = document.createElement('ui-button') as UiButton;
    button.slot = 'actions';
    button.setAttribute('size', 'sm');
    button.setAttribute('variant', 'secondary');
    button.textContent = action.label;
    button.addEventListener('click', () => {
      action.onClick();
      element.requestClose('action');
    });
    element.append(button);
  }
  region.add(element);
  return { element, dismiss: () => element.dismiss(), closed: element.closed };
}
