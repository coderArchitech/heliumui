import { expect, test } from 'vitest';
import { DEV as devBuild } from './env.dev.js';
import { DEV as prodBuild } from './env.prod.js';

test('DEV is true in the development build and false in the production build', () => {
  expect(devBuild).toBe(true);
  expect(prodBuild).toBe(false);
});
