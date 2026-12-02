/**
 * Shared test fixture: fails a test on any console error or uncaught page error (hydration
 * mismatches, CSP violations, Lit errors), and opens the pilot form scenario.
 */
import { expect, test as base } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

export { expect };

export interface PilotForm {
  page: Page;
  email: Locator;
  terms: Locator;
  submit: Locator;
  fill: Locator;
  disabled: Locator;
  out: (id: 'email-value' | 'terms-value' | 'click-count' | 'event-log' | 'form-result') => Locator;
}

export const test = base.extend<{ consoleErrors: string[]; pilot: PilotForm }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      await use(errors);
      expect(errors, 'console errors').toEqual([]);
    },
    { auto: true },
  ],
  pilot: async ({ page }, use) => {
    await page.goto('/scenarios/pilot-form');
    const pilot: PilotForm = {
      page,
      email: page.getByRole('textbox', { name: 'Email' }),
      terms: page.getByRole('checkbox', { name: 'Accept terms' }),
      submit: page.getByRole('button', { name: 'Submit' }),
      fill: page.getByRole('button', { name: 'Fill from code' }),
      disabled: page.getByRole('button', { name: 'Disabled' }),
      out: (id) => page.getByTestId(id),
    };
    // The page is ready once the elements are defined and rendered (and, with SSR, hydrated).
    await expect(pilot.email).toBeVisible();
    await expect(page.getByTestId('framework')).toBeVisible();
    await use(pilot);
  },
});
