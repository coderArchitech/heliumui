/**
 * Browser commands for the Vitest browser projects (TDD §21), registered in the root
 * `vitest.config.ts`. They run in Node with the Playwright page; tests call them through
 * `test-utils/media`.
 *
 * @module
 */
import type {} from '@vitest/browser-playwright';
import type { BrowserCommand } from 'vitest/node';
import type { MediaEmulation } from './media.js';

/** `page.emulateMedia()` for the page that holds the test iframe (forced colours, reduced motion). */
export const emulateMedia: BrowserCommand<[options: MediaEmulation]> = async (context, options) => {
  if (context.provider.name !== 'playwright') {
    throw new Error(`emulateMedia needs the Playwright provider, not ${context.provider.name}`);
  }
  await context.page.emulateMedia(options);
};

export const commands = { emulateMedia };
