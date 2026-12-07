// Browser tests for ui-toast, ui-toast-region and toast() (TDD §11, §12, §21): auto-close and
// its pause on hover and focus, the queue, the announcement, cancelable close, and the move
// into an open modal dialog that keeps toasts usable above it (spike S4).
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap, toKeyboardText } from 'test-utils/keyboard';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import '../dialog/define.js';
import './define.js';
import type { UiDialog } from '../dialog/define.js';
import {
  type UiToast,
  UiToastRegion,
  toast,
  toastKeyboard,
  toastRegionKeyboard,
  type ToastCloseDetail,
} from './define.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const region = () => document.querySelector<UiToastRegion>('ui-toast-region')!;
const regionPanel = () => part(region(), 'panel');

async function settle(el: HTMLElement & { updateComplete: Promise<unknown> }) {
  await el.updateComplete;
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const t of document.querySelectorAll<UiToast>('ui-toast')) t.dismiss();
  document.querySelectorAll('ui-dialog').forEach((d) => d.remove());
});

describe('ui-toast', () => {
  describe('rendering and semantics', () => {
    test('renders the label, message and a named close button', async () => {
      const el = await fixture<UiToast>(
        html`<ui-toast label="Saved">Your changes are saved.</ui-toast>`,
      );
      expect(part(el, 'label').hidden).toBe(false);
      expect(part(el, 'label').textContent!.trim()).toBe('Saved');
      expect(part(el, 'actions').hidden).toBe(true);
      expect(part(el, 'control').getAttribute('aria-label')).toBe('Close');
    });

    test('hides the label part without a label', async () => {
      const el = await fixture<UiToast>(html`<ui-toast>Hi</ui-toast>`);
      expect(part(el, 'label').hidden).toBe(true);
    });

    test('reflects variant, label and duration with their defaults', async () => {
      const el = await fixture<UiToast>(html`<ui-toast>Hi</ui-toast>`);
      expect(el.variant).toBe('info');
      expect(el.duration).toBe(5000);
      el.variant = 'danger';
      await el.updateComplete;
      expect(el.getAttribute('variant')).toBe('danger');
    });
  });

  describe('announcement', () => {
    test('announces the label and message, politely, without the action text', async () => {
      vi.useRealTimers();
      await fixture<UiToast>(
        html`<ui-toast label="Deleted"
          >File removed.<button slot="actions">Undo</button></ui-toast
        >`,
      );
      await vi.waitFor(() =>
        expect(document.querySelector('[data-ui-announcer="polite"]')!.textContent).toBe(
          'Deleted. File removed.',
        ),
      );
    });

    test('announces danger and warning assertively', async () => {
      vi.useRealTimers();
      await fixture<UiToast>(html`<ui-toast variant="danger">Connection lost</ui-toast>`);
      await vi.waitFor(() =>
        expect(document.querySelector('[data-ui-announcer="assertive"]')!.textContent).toBe(
          'Connection lost',
        ),
      );
    });
  });

  describe('closing', () => {
    test('closes itself after duration with a ui-close timeout', async () => {
      const el = await fixture<UiToast>(html`<ui-toast duration="1000">Hi</ui-toast>`);
      const onClose = vi.fn((event: Event) => (event as CustomEvent<ToastCloseDetail>).detail);
      el.addEventListener('ui-close', onClose);
      vi.advanceTimersByTime(999);
      expect(el.isConnected).toBe(true);
      vi.advanceTimersByTime(1);
      expect(onClose).toHaveReturnedWith({ source: 'timeout' });
      expect(el.isConnected).toBe(false);
      await expect(el.closed).resolves.toBeUndefined();
    });

    test('duration 0 and toasts with actions stay', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <ui-toast duration="0">Stays</ui-toast>
          <ui-toast duration="100">Undo? <button slot="actions">Undo</button></ui-toast>
        </div>`,
      );
      vi.advanceTimersByTime(60_000);
      expect(wrapper.querySelectorAll('ui-toast')).toHaveLength(2);
    });

    test('the close button fires a cancelable ui-close', async () => {
      const el = await fixture<UiToast>(html`<ui-toast>Hi</ui-toast>`);
      const onClose = vi.fn((event: Event) => {
        event.preventDefault();
        return (event as CustomEvent<ToastCloseDetail>).detail;
      });
      el.addEventListener('ui-close', onClose);
      part(el, 'control').click();
      expect(onClose).toHaveReturnedWith({ source: 'close-button' });
      expect(el.isConnected).toBe(true); // cancelled
      el.removeEventListener('ui-close', onClose);
      part(el, 'control').click();
      expect(el.isConnected).toBe(false);
    });

    test('dismiss() removes it without an event', async () => {
      const el = await fixture<UiToast>(html`<ui-toast>Hi</ui-toast>`);
      const onClose = vi.fn();
      el.addEventListener('ui-close', onClose);
      el.dismiss();
      expect(el.isConnected).toBe(false);
      expect(onClose).not.toHaveBeenCalled();
    });

    test('pause() keeps the time left and resume() continues it', async () => {
      const el = await fixture<UiToast>(html`<ui-toast duration="1000">Hi</ui-toast>`);
      vi.advanceTimersByTime(600);
      el.pause();
      expect(el.matches(':state(paused)')).toBe(true);
      vi.advanceTimersByTime(5000);
      expect(el.isConnected).toBe(true);
      el.resume();
      vi.advanceTimersByTime(399);
      expect(el.isConnected).toBe(true);
      vi.advanceTimersByTime(1);
      expect(el.isConnected).toBe(false);
    });
  });

  describe('keyboard', () => {
    test('follows toastKeyboard', async () => {
      vi.useRealTimers();
      const el = await fixture<UiToast>(html`<ui-toast duration="0">Hi</ui-toast>`);
      el.addEventListener('ui-close', (e) => e.preventDefault());
      await testKeyboardMap(el, toastKeyboard, {
        setup: () => part(el, 'control').focus(),
        events: ['ui-close'],
      });
    });
  });
});

describe('toast()', () => {
  test('creates one region in the body and shows toasts in its popover', async () => {
    const first = toast('Saved');
    toast({ message: 'Sent', label: 'Mail', variant: 'success', duration: 0 });
    await settle(region());
    expect(document.querySelectorAll('ui-toast-region')).toHaveLength(1);
    expect(region().parentElement).toBe(document.body);
    expect(region().toasts).toHaveLength(2);
    expect(first.element.textContent).toBe('Saved');
    expect(regionPanel().matches(':popover-open')).toBe(true);
    expect(regionPanel().getAttribute('role')).toBe('region');
    expect(regionPanel().getAttribute('aria-label')).toBe('Notifications');
  });

  test('hides the region when the last toast closes', async () => {
    const { dismiss, closed } = toast('Saved');
    await settle(region());
    dismiss();
    await closed;
    await settle(region());
    expect(regionPanel().matches(':popover-open')).toBe(false);
  });

  test('sets the message as text, never markup', async () => {
    const { element } = toast('<img src=x onerror=alert(1)>');
    expect(element.querySelector('img')).toBeNull();
  });

  test('shows at most three and queues the rest', async () => {
    const handles = Array.from({ length: 5 }, (_, i) => toast({ message: `T${i}`, duration: 0 }));
    await settle(region());
    expect(region().toasts.map((t) => t.textContent)).toEqual(['T0', 'T1', 'T2']);
    handles[4]!.dismiss(); // a queued toast dismissed from code never shows
    handles[0]!.dismiss();
    await settle(region());
    expect(region().toasts.map((t) => t.textContent)).toEqual(['T1', 'T2', 'T3']);
  });

  test('an action runs onClick, then closes the toast with source action', async () => {
    const onClick = vi.fn();
    const { element, closed } = toast({ message: 'Deleted', action: { label: 'Undo', onClick } });
    const onClose = vi.fn((event: Event) => (event as CustomEvent<ToastCloseDetail>).detail);
    element.addEventListener('ui-close', onClose);
    await settle(region());
    vi.advanceTimersByTime(60_000); // no auto-close with an action
    expect(element.isConnected).toBe(true);
    element.querySelector<HTMLElement>('ui-button')!.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(onClose).toHaveReturnedWith({ source: 'action' });
    await closed;
  });

  test('hovering the region pauses its toasts; leaving resumes them', async () => {
    vi.useRealTimers();
    const outside = await fixture<HTMLButtonElement>(
      html`<button style="margin-block-start: 400px">Outside</button>`,
    );
    const { element } = toast({ message: 'Hi', duration: 60_000 });
    await settle(region());
    await userEvent.hover(part(element, 'control'));
    await expect.poll(() => element.matches(':state(paused)')).toBe(true);
    await userEvent.hover(outside); // tokens are not loaded here, so the region is at the top
    await expect.poll(() => element.matches(':state(paused)')).toBe(false);
  });

  test('focus in the region pauses its toasts', async () => {
    vi.useRealTimers();
    const { element } = toast({ message: 'Hi', duration: 60_000 });
    await settle(region());
    part(element, 'control').focus();
    expect(element.matches(':state(paused)')).toBe(true);
    part(element, 'control').blur();
    expect(element.matches(':state(paused)')).toBe(false);
  });

  test('Alt+T moves focus to the region (toastRegionKeyboard)', async () => {
    // Not testKeyboardMap: the shortcut works from anywhere, so focus starts outside the region.
    vi.useRealTimers();
    expect(toastRegionKeyboard.flatMap((entry) => entry.keys)).toEqual(['Alt+t']);
    const outside = await fixture<HTMLButtonElement>(html`<button>Outside</button>`);
    toast({ message: 'Hi', duration: 0 });
    await settle(region());
    outside.focus();
    await userEvent.keyboard(toKeyboardText('Alt+t'));
    expect(region().shadowRoot!.activeElement).toBe(regionPanel());
    await userEvent.keyboard('{Tab}');
    expect(region().toasts[0]!.shadowRoot!.activeElement).toBe(
      part(region().toasts[0]!, 'control'),
    );
  });

  describe('with a modal dialog open', () => {
    test('moves into the dialog and back, staying open and interactive', async () => {
      vi.useRealTimers();
      const { element } = toast({ message: 'Before', duration: 0 });
      const dialog = await fixture<UiDialog>(
        html`<ui-dialog label="Edit"><input aria-label="Name" /></ui-dialog>`,
      );
      dialog.show();
      await dialog.updateComplete;
      await settle(region());
      expect(region().parentElement).toBe(dialog);
      expect(region().slot).toBe('live');
      expect(regionPanel().matches(':popover-open')).toBe(true);
      // Not inert: its close button takes focus and a click closes the toast.
      part(element, 'control').focus();
      expect(element.shadowRoot!.activeElement).toBe(part(element, 'control'));
      await userEvent.click(part(element, 'control'));
      expect(element.isConnected).toBe(false);
      // Toasts shown while the dialog is open go into it too.
      const during = toast({ message: 'During', duration: 0 });
      await settle(region());
      expect(dialog.contains(during.element)).toBe(true);
      dialog.hide();
      await dialog.updateComplete;
      await settle(region());
      expect(region().parentElement).toBe(document.body);
      expect(region().hasAttribute('slot')).toBe(false);
      expect(regionPanel().matches(':popover-open')).toBe(true);
    });

    test("a toast's ui-close does not reach the dialog's listeners", async () => {
      vi.useRealTimers();
      const dialog = await fixture<UiDialog>(html`<ui-dialog label="Edit"><p>Body</p></ui-dialog>`);
      const onDialogClose = vi.fn();
      dialog.addEventListener('ui-close', onDialogClose);
      dialog.show();
      await dialog.updateComplete;
      const { element } = toast({ message: 'Inside', duration: 0 });
      const onToastClose = vi.fn();
      element.addEventListener('ui-close', onToastClose);
      await settle(region());
      part(element, 'control').click();
      expect(onToastClose).toHaveBeenCalledOnce();
      expect(onDialogClose).not.toHaveBeenCalled();
      expect(dialog.open).toBe(true);
    });

    test('a toast shown above the modal receives the click at its position', async () => {
      vi.useRealTimers();
      const dialog = await fixture<UiDialog>(html`<ui-dialog label="Edit"><p>Body</p></ui-dialog>`);
      dialog.show();
      await dialog.updateComplete;
      const { element } = toast({ message: 'Above', duration: 0 });
      await settle(region());
      const box = part(element, 'control').getBoundingClientRect();
      const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      expect(hit).toBe(element); // retargeted to the host from the document
    });

    test('a region removed with its dialog goes back to the body', async () => {
      vi.useRealTimers();
      toast({ message: 'Hi', duration: 0 });
      const dialog = await fixture<UiDialog>(html`<ui-dialog label="Edit"><p>Body</p></ui-dialog>`);
      dialog.show();
      await dialog.updateComplete;
      await settle(region());
      expect(region().parentElement).toBe(dialog);
      dialog.remove();
      await settle(region());
      expect(region().parentElement).toBe(document.body);
      expect(regionPanel().matches(':popover-open')).toBe(true);
    });
  });
});

describe('ui-toast-region', () => {
  test('is a UiToastRegion with a configurable label and max', async () => {
    const el = await fixture<UiToastRegion>(
      html`<ui-toast-region label="Alerts" max="1"></ui-toast-region>`,
    );
    expect(el).toBeInstanceOf(UiToastRegion);
    expect(part(el, 'panel').getAttribute('aria-label')).toBe('Alerts');
    expect(part(el, 'panel').matches(':popover-open')).toBe(false);
    const a = document.createElement('ui-toast');
    const b = document.createElement('ui-toast');
    el.add(a);
    el.add(b);
    expect(el.toasts).toEqual([a]);
    a.dismiss();
    await settle(el);
    expect(el.toasts).toEqual([b]);
    b.dismiss();
    el.remove();
  });
});
