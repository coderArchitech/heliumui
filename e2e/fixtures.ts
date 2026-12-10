/**
 * Shared test fixture: fails a test on any console error or uncaught page error (hydration
 * mismatches, CSP violations, Lit errors), and opens the pilot form, settings form and date form
 * scenarios.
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

export interface SettingsForm {
  page: Page;
  bio: Locator;
  topics: Locator;
  /** A checkbox in the Topics group, by label. */
  topic: (name: 'News' | 'Events' | 'Offers') => Locator;
  alerts: Locator;
  plan: Locator;
  /** A radio in the Plan group, by label. */
  planOption: (name: 'Free' | 'Pro' | 'Team') => Locator;
  country: Locator;
  /** An option in the Country select's list, by text. */
  countryOption: (name: 'Germany' | 'France' | 'Japan' | 'North Korea') => Locator;
  submit: Locator;
  reset: Locator;
  fill: Locator;
  out: (
    id:
      | 'bio-value'
      | 'topics-value'
      | 'alerts-value'
      | 'plan-value'
      | 'country-value'
      | 'event-log'
      | 'form-result',
  ) => Locator;
}

export interface DateForm {
  page: Page;
  /** The date picker's text input. */
  start: Locator;
  /** The button that opens the calendar. */
  toggle: Locator;
  /** The calendar popup. */
  dialog: Locator;
  /** A day in the open calendar, by its full accessible name (`Thursday, November 26, 2026`). */
  day: (name: string) => Locator;
  /** The range picker's text input, calendar button and popup. */
  stay: Locator;
  stayToggle: Locator;
  stayDialog: Locator;
  /** A day in the range picker's open calendar, by its full accessible name. */
  stayDay: (name: string) => Locator;
  submit: Locator;
  reset: Locator;
  fill: Locator;
  out: (id: 'start-value' | 'stay-value' | 'event-log' | 'form-result') => Locator;
}

export const test = base.extend<{
  consoleErrors: string[];
  pilot: PilotForm;
  settings: SettingsForm;
  dates: DateForm;
}>({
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
  settings: async ({ page }, use) => {
    await page.goto('/scenarios/settings-form');
    const settings: SettingsForm = {
      page,
      bio: page.getByRole('textbox', { name: 'Bio' }),
      // The group's host carries `data-user-invalid`; its role="group" is in the shadow root.
      topics: page.locator('ui-checkbox-group'),
      topic: (name) => page.getByRole('checkbox', { name }),
      alerts: page.getByRole('switch', { name: 'Email alerts' }),
      plan: page.getByRole('radiogroup', { name: 'Plan' }),
      planOption: (name) => page.getByRole('radio', { name }),
      country: page.getByRole('combobox', { name: 'Country' }),
      countryOption: (name) => page.getByRole('option', { name }),
      submit: page.getByRole('button', { name: 'Submit' }),
      reset: page.getByRole('button', { name: 'Reset' }),
      fill: page.getByRole('button', { name: 'Fill from code' }),
      out: (id) => page.getByTestId(id),
    };
    await expect(settings.bio).toBeVisible();
    await expect(settings.alerts).toBeChecked();
    await expect(page.getByTestId('framework')).toBeVisible();
    await use(settings);
  },
  dates: async ({ page }, use) => {
    await page.goto('/scenarios/date-form');
    // Both pickers name their button and popup "Choose date": scope by element.
    const single = page.locator('ui-date-picker');
    const range = page.locator('ui-date-range-picker');
    const dialog = single.getByRole('dialog', { name: 'Choose date' });
    const stayDialog = range.getByRole('dialog', { name: 'Choose date' });
    const dates: DateForm = {
      page,
      start: page.getByRole('textbox', { name: 'Start date' }),
      toggle: single.getByRole('button', { name: 'Choose date' }),
      dialog,
      day: (name) => dialog.getByRole('gridcell', { name, exact: true }),
      stay: page.getByRole('textbox', { name: 'Stay' }),
      stayToggle: range.getByRole('button', { name: 'Choose date' }),
      stayDialog,
      stayDay: (name) => stayDialog.getByRole('gridcell', { name, exact: true }),
      submit: page.getByRole('button', { name: 'Submit' }),
      reset: page.getByRole('button', { name: 'Reset' }),
      fill: page.getByRole('button', { name: 'Fill from code' }),
      out: (id) => page.getByTestId(id),
    };
    await expect(dates.start).toBeVisible();
    await expect(page.getByTestId('framework')).toBeVisible();
    await use(dates);
  },
});
