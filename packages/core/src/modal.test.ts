import { afterEach, describe, expect, test, vi } from 'vitest';
import { announce } from './announce.js';
import { modalClosed, modalOpened, onModalChange, placeInModal, topModal } from './modal.js';

const hosts: HTMLElement[] = [];
function host() {
  const el = document.createElement('div');
  document.body.append(el);
  hosts.push(el);
  return el;
}

afterEach(() => {
  for (const el of hosts.splice(0)) {
    modalClosed(el);
    el.remove();
  }
});

describe('modal stack', () => {
  test('tracks the topmost open modal and notifies listeners', () => {
    const listener = vi.fn(() => topModal());
    const off = onModalChange(listener);
    const a = host();
    const b = host();
    modalOpened(a);
    modalOpened(b);
    modalOpened(b); // once only
    expect(topModal()).toBe(b);
    modalClosed(b);
    modalClosed(b); // not open: ignored
    expect(topModal()).toBe(a);
    off();
    modalClosed(a);
    expect(topModal()).toBeUndefined();
    expect(listener.mock.results.map((r) => r.value)).toEqual([a, b, a]);
  });

  test('locks page scrolling while any modal is open and restores the old styles', () => {
    const root = document.documentElement.style;
    root.overflow = 'clip';
    const a = host();
    const b = host();
    modalOpened(a);
    modalOpened(b);
    expect(root.overflow).toBe('hidden');
    modalClosed(a);
    expect(root.overflow).toBe('hidden'); // b is still open
    modalClosed(b);
    expect(root.overflow).toBe('clip');
    expect(root.scrollbarGutter).toBe('');
    root.overflow = '';
  });

  test('reserves the scrollbar gutter only when the page had a scrollbar', () => {
    const root = document.documentElement.style;
    const a = host();
    modalOpened(a);
    // A page that fits has no scrollbar: reserving a gutter would shift it.
    expect(root.scrollbarGutter).toBe('');
    modalClosed(a);

    const tall = host();
    tall.style.blockSize = '300vh';
    // Overlay scrollbars (no width) need no gutter either.
    const scrollbar = innerWidth > document.documentElement.clientWidth;
    modalOpened(a);
    expect(root.overflow).toBe('hidden');
    expect(root.scrollbarGutter).toBe(scrollbar ? 'stable' : '');
    modalClosed(a);
    expect(root.scrollbarGutter).toBe('');
  });

  test('placeInModal moves an element into the top modal live slot and back', () => {
    const el = document.createElement('span');
    placeInModal(el);
    expect(el.parentNode).toBe(document.body);
    const modal = host();
    modalOpened(modal);
    placeInModal(el);
    expect(el.parentNode).toBe(modal);
    expect(el.slot).toBe('live');
    modalClosed(modal);
    placeInModal(el);
    expect(el.parentNode).toBe(document.body);
    expect(el.hasAttribute('slot')).toBe(false);
    el.remove();
  });

  test('announce() writes into the open modal, where it is not inert', async () => {
    const modal = host();
    modalOpened(modal);
    await announce('Saved in the dialog');
    const region = document.querySelector('[data-ui-announcer="polite"]')!;
    expect(region.parentNode).toBe(modal);
    expect(region.textContent).toBe('Saved in the dialog');
    modalClosed(modal);
    await announce('Saved on the page');
    expect(region.parentNode).toBe(document.body);
  });
});
