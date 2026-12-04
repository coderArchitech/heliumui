// ui-icon's modules import in plain Node (SSR, FR-SSR-3) without touching the DOM, and the
// registry and parser degrade to "nothing to render" there. Runs in the Vitest `node` project.
import { expect, test } from 'vitest';

test('the registry and sanitiser import and run without a DOM', async () => {
  expect(typeof document).toBe('undefined');
  const { registerIcons, setIconResolver, iconNode } = await import('./registry.js');
  const { parseIcon, ICON_POLICY } = await import('./sanitize.js');
  registerIcons({ save: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"/>' });
  setIconResolver(null);
  expect(parseIcon('<svg/>')).toBeNull();
  expect(iconNode('<svg/>')).toBeNull();
  expect(ICON_POLICY).toBe('heliumui-icons');
});
