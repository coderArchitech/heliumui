import { describe, expect, test, vi } from 'vitest';
import { announce } from './announce.js';

const region = (politeness: string) =>
  document.querySelector<HTMLElement>(`[data-ui-announcer="${politeness}"]`);

describe('announce()', () => {
  test('writes the message to a polite live region in the document after a frame', async () => {
    const done = announce('Saved');
    const el = region('polite')!;
    expect(el.parentElement).toBe(document.body);
    expect(el.getAttribute('aria-live')).toBe('polite');
    expect(el.getAttribute('aria-atomic')).toBe('true');
    expect(el.textContent).toBe('');
    await done;
    expect(el.textContent).toBe('Saved');
  });

  test('uses a separate assertive region', async () => {
    await announce('Connection lost', { politeness: 'assertive' });
    const el = region('assertive')!;
    expect(el.getAttribute('aria-live')).toBe('assertive');
    expect(el.textContent).toBe('Connection lost');
    expect(region('polite')).not.toBe(el);
  });

  test('creates each region once', async () => {
    await announce('One');
    await announce('Two');
    expect(document.querySelectorAll('[data-ui-announcer="polite"]')).toHaveLength(1);
    expect(region('polite')!.textContent).toBe('Two');
  });

  test('clears the region before re-setting it, so a repeated message is read again', async () => {
    await announce('Same');
    const el = region('polite')!;
    const changes: string[] = [];
    const observer = new MutationObserver(() => changes.push(el.textContent ?? ''));
    observer.observe(el, { childList: true, characterData: true, subtree: true });
    await announce('Same');
    await new Promise((r) => setTimeout(r, 0));
    observer.disconnect();
    expect(changes).toEqual(['', 'Same']);
  });

  test('is visually hidden but not hidden from assistive technology', async () => {
    await announce('Hidden');
    const el = region('polite')!;
    const rect = el.getBoundingClientRect();
    expect(rect.width).toBeLessThanOrEqual(1);
    expect(rect.height).toBeLessThanOrEqual(1);
    expect(getComputedStyle(el).display).not.toBe('none');
    expect(getComputedStyle(el).visibility).toBe('visible');
    expect(el.hasAttribute('aria-hidden')).toBe(false);
  });

  test('re-attaches a region that was removed from the document', async () => {
    await announce('First');
    region('polite')!.remove();
    await announce('Back');
    expect(region('polite')!.textContent).toBe('Back');
  });

  test('does nothing without a document body', async () => {
    const body = vi.spyOn(document, 'body', 'get').mockReturnValue(null as unknown as HTMLElement);
    await expect(announce('Nowhere')).resolves.toBeUndefined();
    body.mockRestore();
  });
});
