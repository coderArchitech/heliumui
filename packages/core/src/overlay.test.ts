import { html } from 'lit';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { fixture } from 'test-utils/fixture';
import {
  OverlayController,
  supportsAnchorPositioning,
  type OverlayCloseDetail,
} from './overlay.js';
import { UiElement } from './ui-element.js';

/** A popover component like `ui-popover` (TDD §11). */
class TestPopover extends UiElement {
  static override properties = {
    open: { type: Boolean, reflect: true },
    mode: {},
  };
  declare open: boolean;
  declare mode: 'auto' | 'manual';
  readonly internals = this.attachInternals();
  readonly overlay = new OverlayController(this, {
    panel: () => this.panel,
    anchor: () => this.renderRoot.querySelector('.anchor'),
    internals: this.internals,
  });

  constructor() {
    super();
    this.open = false;
    this.mode = 'auto';
  }

  get panel() {
    return this.shadowRoot?.querySelector<HTMLElement>('[part="panel"]');
  }

  #onTrigger() {
    if (this.open) this.overlay.requestClose('trigger');
    else this.overlay.requestShow();
  }

  override render() {
    return html`<button class="anchor" @click=${this.#onTrigger}>Trigger</button>
      <div part="panel" popover=${this.mode}><button>Inside</button><slot></slot></div>`;
  }
}
customElements.define('test-popover', TestPopover);

/** A dialog component like `ui-dialog`. */
class TestDialog extends UiElement {
  static override properties = { open: { type: Boolean, reflect: true } };
  declare open: boolean;
  lightDismiss = false;
  modal = true;
  readonly overlay = new OverlayController(this, {
    panel: () => this.dialog,
    lightDismiss: () => this.lightDismiss,
    modal: () => this.modal,
  });

  constructor() {
    super();
    this.open = false;
  }

  get dialog() {
    return this.renderRoot.querySelector('dialog')!;
  }

  override render() {
    return html`<dialog>
      <form method="dialog">
        <button type="button">Inside</button><button value="x">Native close</button>
      </form>
    </dialog>`;
  }
}
customElements.define('test-dialog', TestDialog);

const popover = (attrs = html``) =>
  fixture<HTMLDivElement>(
    html`<div>
      <input class="outside" aria-label="Outside" /><test-popover></test-popover>${attrs}
    </div>`,
  ).then((host) => {
    const el = host.querySelector<TestPopover>('test-popover')!;
    return { host, el, outside: host.querySelector<HTMLInputElement>('.outside')! };
  });

const isOpen = (el: TestPopover) => el.panel!.matches(':popover-open');
const trigger = (el: TestPopover) => el.renderRoot.querySelector<HTMLButtonElement>('.anchor')!;
const inside = (root: ParentNode) => root.querySelector<HTMLButtonElement>('button:not(.anchor)')!;

/** Records ui-open / ui-close events on document. */
function recordEvents() {
  const events: CustomEvent<OverlayCloseDetail | null>[] = [];
  const listener = (e: Event) => events.push(e as CustomEvent<OverlayCloseDetail | null>);
  document.addEventListener('ui-open', listener);
  document.addEventListener('ui-close', listener);
  return {
    events,
    stop() {
      document.removeEventListener('ui-open', listener);
      document.removeEventListener('ui-close', listener);
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('OverlayController with popover="auto"', () => {
  test('opens and closes when open is set from code, without events', async () => {
    const { el } = await popover();
    const rec = recordEvents();
    el.open = true;
    await el.updateComplete;
    expect(isOpen(el)).toBe(true);
    expect(el.overlay.isOpen).toBe(true);
    expect(el.matches(':state(open)')).toBe(true);
    el.open = false;
    await el.updateComplete;
    expect(isOpen(el)).toBe(false);
    expect(el.matches(':state(open)')).toBe(false);
    rec.stop();
    expect(rec.events).toEqual([]);
  });

  test('show(), hide() and toggle() drive the open property', async () => {
    const { el } = await popover();
    el.overlay.show();
    expect(el.open).toBe(true);
    expect(isOpen(el)).toBe(true);
    el.overlay.toggle();
    expect(el.open).toBe(false);
    expect(isOpen(el)).toBe(false);
    el.overlay.toggle();
    expect(isOpen(el)).toBe(true);
    el.overlay.hide();
    expect(isOpen(el)).toBe(false);
  });

  test('a user open fires ui-open, and a user close fires a cancelable ui-close', async () => {
    const { el } = await popover();
    const rec = recordEvents();
    await userEvent.click(trigger(el));
    expect(isOpen(el)).toBe(true);
    expect(el.open).toBe(true);
    expect(rec.events.map((e) => e.type)).toEqual(['ui-open']);
    expect(el.overlay.requestShow()).toBe(false); // already open

    expect(el.overlay.requestClose('trigger')).toBe(true);
    rec.stop();
    const close = rec.events[1]!;
    expect(close.type).toBe('ui-close');
    expect(close.cancelable).toBe(true);
    expect(close.bubbles && close.composed).toBe(true);
    expect(close.detail).toEqual({ source: 'trigger' });
    expect(el.open).toBe(false);
    expect(el.overlay.requestClose('trigger')).toBe(false); // already closed
  });

  test('cancelling ui-close keeps it open', async () => {
    const { el } = await popover();
    el.overlay.show();
    el.addEventListener('ui-close', (e) => e.preventDefault(), { once: true });
    expect(el.overlay.requestClose('trigger')).toBe(false);
    expect(isOpen(el)).toBe(true);
    expect(el.open).toBe(true);
  });

  test('an outside click light-dismisses it with a non-cancelable ui-close', async () => {
    const { el, outside } = await popover();
    el.overlay.show();
    const rec = recordEvents();
    await userEvent.click(outside);
    rec.stop();
    expect(isOpen(el)).toBe(false);
    expect(el.open).toBe(false);
    expect(rec.events).toHaveLength(1);
    expect(rec.events[0]!.detail).toEqual({ source: 'light-dismiss' });
    expect(rec.events[0]!.cancelable).toBe(false);
    // Focus goes where the user clicked, not back to the trigger.
    expect(document.activeElement).toBe(outside);
  });

  test('Escape light-dismisses it and focus returns to the trigger', async () => {
    const { el } = await popover();
    trigger(el).focus();
    el.overlay.show();
    inside(el.panel!).focus();
    await userEvent.keyboard('{Escape}');
    expect(isOpen(el)).toBe(false);
    expect(el.open).toBe(false);
    expect(el.shadowRoot!.activeElement).toBe(trigger(el));
  });

  test('returns focus to the element focused before opening when focus was inside', async () => {
    const { el, outside } = await popover();
    outside.focus();
    el.overlay.show();
    inside(el.panel!).focus();
    el.overlay.hide();
    expect(document.activeElement).toBe(outside);
  });

  test('returns focus when focus is inside slotted content', async () => {
    const { el, outside } = await popover();
    const slotted = Object.assign(document.createElement('button'), { textContent: 'Slotted' });
    el.append(slotted);
    await el.updateComplete;
    outside.focus();
    el.overlay.show();
    slotted.focus();
    el.overlay.hide();
    expect(document.activeElement).toBe(outside);
  });

  test('returnFocus: false never moves focus back, even when focus was lost to <body>', async () => {
    const host = Object.assign(document.createElement('div'), {
      open: false,
      addController: () => {},
      removeController: () => {},
      requestUpdate: () => {},
      updateComplete: Promise.resolve(true),
    });
    const panel = Object.assign(document.createElement('div'), { popover: 'manual' });
    const trigger = Object.assign(document.createElement('button'), { textContent: 'Trigger' });
    host.append(trigger, panel);
    document.body.append(host);
    const overlay = new OverlayController(host, { panel: () => panel, returnFocus: false });
    trigger.focus();
    overlay.show();
    expect(panel.matches(':popover-open')).toBe(true);
    trigger.blur(); // focus lost to <body>
    overlay.hide();
    expect(document.activeElement).toBe(document.body);
    host.remove();
  });

  test('leaves focus alone when it moved outside the panel before closing', async () => {
    const { el, outside } = await popover();
    trigger(el).focus();
    el.overlay.show();
    outside.focus();
    el.overlay.hide();
    expect(document.activeElement).toBe(outside);
  });

  test('keeps a nested popover and its parent open together (light dismiss nesting)', async () => {
    const { el } = await popover();
    const child = document.createElement('test-popover') as TestPopover;
    el.append(child);
    await child.updateComplete;
    el.overlay.show();
    child.overlay.show();
    expect(isOpen(el) && isOpen(child)).toBe(true);
    const rec = recordEvents();
    el.overlay.requestClose('trigger');
    rec.stop();
    expect(isOpen(child)).toBe(false);
    expect(child.open).toBe(false);
    expect(rec.events.map((e) => (e.target as Element).localName + ':' + e.detail!.source)).toEqual(
      ['test-popover:trigger', 'test-popover:light-dismiss'],
    );
  });

  test('closes without events or focus moves on disconnect, and reopens on reconnect', async () => {
    const { el, host, outside } = await popover();
    el.overlay.show();
    outside.focus();
    const rec = recordEvents();
    el.remove();
    expect(el.overlay.isOpen).toBe(false);
    expect(el.matches(':state(open)')).toBe(false);
    expect(document.activeElement).toBe(outside);
    host.append(el);
    rec.stop();
    expect(rec.events).toEqual([]);
    expect(el.open).toBe(true);
    expect(isOpen(el)).toBe(true);
  });

  test('ignores a close request while the panel has not rendered', () => {
    const el = document.createElement('test-popover') as TestPopover;
    el.overlay.show();
    expect(el.overlay.isOpen).toBe(false);
    expect(el.open).toBe(true);
  });
});

describe('OverlayController with popover="manual"', () => {
  async function manual() {
    const result = await popover();
    result.el.mode = 'manual';
    await result.el.updateComplete;
    return result;
  }

  test('Escape fires a cancelable ui-close with source escape', async () => {
    const { el } = await manual();
    el.overlay.show();
    const rec = recordEvents();
    await userEvent.keyboard('{Escape}');
    rec.stop();
    expect(isOpen(el)).toBe(false);
    expect(rec.events[0]!.detail).toEqual({ source: 'escape' });
    expect(rec.events[0]!.cancelable).toBe(true);
  });

  test('cancelling the Escape close keeps it open', async () => {
    const { el } = await manual();
    el.overlay.show();
    el.addEventListener('ui-close', (e) => e.preventDefault(), { once: true });
    await userEvent.keyboard('{Escape}');
    expect(isOpen(el)).toBe(true);
  });

  test('does not light-dismiss on an outside click', async () => {
    const { el, outside } = await manual();
    el.overlay.show();
    await userEvent.click(outside);
    expect(isOpen(el)).toBe(true);
  });

  test('Escape closes only the innermost open overlay', async () => {
    const { el } = await manual();
    const second = await manual();
    el.overlay.show();
    second.el.overlay.show();
    await userEvent.keyboard('{Escape}');
    expect(isOpen(second.el)).toBe(false);
    expect(isOpen(el)).toBe(true);
    await userEvent.keyboard('{Escape}');
    expect(isOpen(el)).toBe(false);
  });

  test('ignores other keys and Escape handled by someone else', async () => {
    const { el } = await manual();
    el.overlay.show();
    await userEvent.keyboard('{Enter}');
    const stopper = (e: KeyboardEvent) => e.preventDefault();
    document.addEventListener('keydown', stopper, { capture: true });
    await userEvent.keyboard('{Escape}');
    document.removeEventListener('keydown', stopper, { capture: true });
    expect(isOpen(el)).toBe(true);
  });

  test('listens to document keydown only while open', async () => {
    const { el } = await manual();
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    el.overlay.show();
    expect(add.mock.calls.filter((c) => c[0] === 'keydown')).toHaveLength(1);
    el.overlay.hide();
    const handler = add.mock.calls.find((c) => c[0] === 'keydown')![1];
    expect(remove.mock.calls.some((c) => c[0] === 'keydown' && c[1] === handler)).toBe(true);
  });

  test('removes the document listener on disconnect', async () => {
    const { el } = await manual();
    el.overlay.show();
    const remove = vi.spyOn(document, 'removeEventListener');
    el.remove();
    expect(remove.mock.calls.some((c) => c[0] === 'keydown')).toBe(true);
  });
});

describe('OverlayController with <dialog>', () => {
  const dialog = () => fixture<TestDialog>(html`<test-dialog></test-dialog>`);

  test('opens a modal dialog', async () => {
    const el = await dialog();
    el.overlay.show();
    expect(el.dialog.open).toBe(true);
    expect(el.dialog.matches(':modal')).toBe(true);
  });

  test('Escape becomes a cancelable ui-close with source escape', async () => {
    const el = await dialog();
    el.overlay.show();
    inside(el.dialog).focus();
    const rec = recordEvents();
    await userEvent.keyboard('{Escape}');
    rec.stop();
    expect(el.dialog.open).toBe(false);
    expect(el.open).toBe(false);
    expect(rec.events.map((e) => [e.detail!.source, e.cancelable])).toEqual([['escape', true]]);
  });

  test('cancelling the Escape ui-close keeps the dialog open', async () => {
    const el = await dialog();
    el.overlay.show();
    inside(el.dialog).focus();
    el.addEventListener('ui-close', (e) => e.preventDefault(), { once: true });
    await userEvent.keyboard('{Escape}');
    expect(el.dialog.open).toBe(true);
    expect(el.open).toBe(true);
  });

  test('a backdrop click closes only with lightDismiss', async () => {
    const el = await dialog();
    el.overlay.show();
    el.dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(el.dialog.open).toBe(true);
    el.lightDismiss = true;
    await userEvent.click(inside(el.dialog)); // a click inside never closes
    expect(el.dialog.open).toBe(true);
    const rec = recordEvents();
    el.dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    rec.stop();
    expect(el.dialog.open).toBe(false);
    expect(rec.events[0]!.detail).toEqual({ source: 'backdrop' });
  });

  test('a native close (form method="dialog") syncs open and fires ui-close', async () => {
    const el = await dialog();
    el.overlay.show();
    const closed = new Promise<CustomEvent<OverlayCloseDetail>>((resolve) =>
      el.addEventListener('ui-close', (e) => resolve(e as CustomEvent<OverlayCloseDetail>), {
        once: true,
      }),
    );
    await userEvent.click(el.dialog.querySelector<HTMLButtonElement>('button[value="x"]')!);
    expect((await closed).detail).toEqual({ source: 'light-dismiss' });
    expect(el.open).toBe(false);
  });

  test('can open non-modally', async () => {
    const el = await dialog();
    el.modal = false;
    el.overlay.show();
    expect(el.dialog.open).toBe(true);
    expect(el.dialog.matches(':modal')).toBe(false);
  });

  test('closes the dialog on disconnect, and reopens it on reconnect', async () => {
    const el = await dialog();
    const parent = el.parentElement!;
    el.overlay.show();
    el.remove();
    expect(el.dialog.open).toBe(false);
    parent.append(el);
    expect(el.dialog.matches(':modal')).toBe(true);
  });
});

describe('position fallback', () => {
  test('is not loaded where CSS anchor positioning is supported', async () => {
    vi.spyOn(CSS, 'supports').mockReturnValue(true);
    expect(supportsAnchorPositioning()).toBe(true);
    const { el } = await popover();
    el.overlay.show();
    await new Promise((r) => setTimeout(r, 50));
    expect(el.panel!.style.position).toBe('');
  });

  test('loads position-fallback on open where anchor positioning is missing', async () => {
    vi.spyOn(CSS, 'supports').mockReturnValue(false);
    expect(supportsAnchorPositioning()).toBe(false);
    const { el } = await popover();
    el.overlay.show();
    // Cold dynamic import plus one frame; allow for a loaded machine.
    await expect.poll(() => el.panel!.style.translate, { timeout: 5000 }).not.toBe('');
    expect(el.panel!.style.position).toBe('fixed');
    const a = trigger(el).getBoundingClientRect();
    expect(el.panel!.getBoundingClientRect().top).toBeGreaterThanOrEqual(a.bottom);
    el.overlay.hide();
    expect(el.panel!.style.position).toBe('');
    expect(el.panel!.style.translate).toBe('');
  });

  test('does not position a panel that closed before the module loaded', async () => {
    vi.spyOn(CSS, 'supports').mockReturnValue(false);
    const { el } = await popover();
    await import('./position-fallback.js'); // make sure the import resolves quickly
    el.overlay.show();
    el.overlay.hide();
    await new Promise((r) => setTimeout(r, 50));
    expect(el.panel!.style.position).toBe('');
  });
});

describe('shift into view (PA-16)', () => {
  /** Opens the test popover with its panel placed by `css` (fixed, as the top layer is). */
  async function placed(css: string) {
    const { el } = await popover();
    el.panel!.style.cssText = `position: fixed; inset: auto; top: 10px; margin: 0; ${css}`;
    el.overlay.show();
    const rect = () => el.panel!.getBoundingClientRect();
    return { el, rect };
  }
  const vw = () => document.documentElement.clientWidth;

  test('moves a panel cut at the inline-start edge 8px inside the viewport', async () => {
    const { el, rect } = await placed('left: -50px; width: 100px;');
    await expect.poll(() => Math.round(rect().left)).toBe(8);
    expect(el.panel!.style.transform).toBe('translateX(58px)');
    expect(rect().top).toBe(10); // never on the block axis
  });

  test('moves a panel cut at the inline-end edge 8px inside the viewport', async () => {
    const { rect } = await placed('left: calc(100vw - 50px); width: 100px;');
    await expect.poll(() => Math.round(rect().right)).toBe(vw() - 8);
  });

  test('keeps the inline-start edge in view when the panel is wider than the viewport', async () => {
    const { rect } = await placed('left: 40px; width: calc(100vw + 20px);');
    await expect.poll(() => Math.round(rect().left)).toBe(8);
  });

  test('leaves a panel that is in view alone, also at the very edge', async () => {
    const { el } = await placed('left: 0; width: 100px;');
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    expect(el.panel!.style.transform).toBe('');
  });

  test('measures again when the panel resizes, and removes the shift on close', async () => {
    const { el, rect } = await placed('left: calc(100vw - 150px); width: 100px;');
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    expect(el.panel!.style.transform).toBe('');
    el.panel!.style.width = '200px';
    await expect.poll(() => Math.round(rect().right)).toBe(vw() - 8);
    el.overlay.hide();
    expect(el.panel!.style.transform).toBe('');
  });

  test('measures again after a scroll, one read per frame, until the shift is stable', async () => {
    const { el, rect } = await placed('left: 20px; width: 100px;');
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const read = vi.spyOn(el.panel!, 'getBoundingClientRect');
    el.panel!.style.left = '-40px'; // the anchor moved; no resize
    dispatchEvent(new Event('scroll'));
    dispatchEvent(new Event('scroll'));
    await expect.poll(() => el.panel!.style.transform).toBe('translateX(48px)');
    // Two scroll events, one read; then one read per frame until the shift has held for two
    // frames (an engine may settle the anchored position a frame or two late), then it stops.
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    expect(read).toHaveBeenCalledTimes(3);
    read.mockRestore();
    expect(Math.round(rect().left)).toBe(8);
  });

  test('checks again on the next frames even when the first read needs no shift', async () => {
    const { el, rect } = await placed('left: 20px; width: 100px;');
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    // A late anchored-position change after an in-bounds first read (WebKit), with no resize
    // and no scroll: the follow-up checks catch it.
    el.panel!.style.width = '101px'; // resize: first read, in bounds
    await new Promise((r) => requestAnimationFrame(r));
    el.panel!.style.left = '-40px'; // then it moves, without resizing
    await expect.poll(() => el.panel!.style.transform).toBe('translateX(48px)');
    expect(Math.round(rect().left)).toBe(8);
  });

  test('shifts a panel that moves out of view long after it opened, with no resize or scroll', async () => {
    const { el, rect } = await placed('left: 20px; width: 100px;');
    // Let every follow-up check finish, as when the trigger moves much later (its row lays out).
    for (let i = 0; i < 10; i++) await new Promise((r) => requestAnimationFrame(r));
    expect(el.panel!.style.transform).toBe('');
    // On failure, report the visible fractions this engine gives the panel.
    const ratios: number[] = [];
    const watch = new IntersectionObserver(
      (entries) =>
        ratios.push(...entries.map((e) => Math.round(e.intersectionRatio * 1000) / 1000)),
      { threshold: [0, 0.25, 0.5, 0.75, 0.9, 0.99, 1] },
    );
    watch.observe(el.panel!);
    el.panel!.style.left = '-40px';
    await expect
      .poll(() => el.panel!.style.transform)
      .toBe('translateX(48px)')
      .catch(() => expect.fail(`no shift; visible fractions seen: ${ratios.join(', ')}`))
      .finally(() => watch.disconnect());
    expect(Math.round(rect().left)).toBe(8);
  });

  test('stops measuring once closed', async () => {
    const { el } = await placed('left: 20px; width: 100px;');
    el.overlay.hide();
    const read = vi.spyOn(el.panel!, 'getBoundingClientRect');
    dispatchEvent(new Event('resize'));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    expect(read).not.toHaveBeenCalled();
  });

  test('does not shift an overlay without an anchor (a dialog)', async () => {
    const el = await fixture<TestDialog>(html`<test-dialog></test-dialog>`);
    el.dialog.style.cssText = 'margin: 0; inset: auto; left: -50px; top: 10px; width: 100px';
    el.overlay.show();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    expect(el.dialog.style.transform).toBe('');
    el.overlay.hide();
  });
});
