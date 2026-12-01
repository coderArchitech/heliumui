/**
 * Setup file for the Vitest `browser` project (TDD §21): removes fixture hosts after each
 * test so tests never see each other's DOM.
 *
 * @module
 */
import { afterEach } from 'vitest';
import { cleanupFixtures } from './fixture.js';

afterEach(() => {
  cleanupFixtures();
});
