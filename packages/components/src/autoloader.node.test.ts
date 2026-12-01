// The CDN autoloader entry imports in plain Node (SSR) without touching the DOM or reading the
// build-time tag map (FR-SSR-3). Runs in the Vitest `node` project.
import { expect, test } from 'vitest';

test('imports without window, document or a custom element registry', async () => {
  expect(typeof document).toBe('undefined');
  await expect(import('./autoloader.js')).resolves.toBeDefined();
});
