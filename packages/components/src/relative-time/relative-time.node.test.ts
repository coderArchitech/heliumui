// SSR safety (TDD §18, FR-SSR-3): the formatters import in plain Node without touching
// `window` or `document`, and creating `ui-relative-time` on the server starts no timer (the
// timer starts after a client render, only while connected). Runs in the Vitest `node` project.
import { afterEach, expect, test, vi } from 'vitest';

afterEach(() => vi.useRealTimers());

test('the formatter entries import without a DOM', async () => {
  expect(typeof document).toBe('undefined');
  for (const entry of ['../format-date/define.js', '../format-number/define.js', './define.js']) {
    await expect(import(/* @vite-ignore */ entry)).resolves.toBeDefined();
  }
});

test('a server-side ui-relative-time keeps no timer', async () => {
  vi.useFakeTimers();
  const { UiRelativeTime } = await import('./relative-time.js');
  const el = new UiRelativeTime();
  el.date = '2026-12-15T10:00:00Z';
  expect(vi.getTimerCount()).toBe(0);
});
