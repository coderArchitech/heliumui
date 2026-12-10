// The order form scenario through each adapter: ui-combobox as a React controlled component,
// with Angular Reactive Forms (UiTextValueAccessor), Vue v-model and plain listeners in HTML.
// Filtering and picking by keyboard and pointer, value binding both ways, events only on user
// input, focus staying in the text field, required validation, FormData on submit and reset.
import { expect, test } from './fixtures.ts';
import type { Page } from '@playwright/test';

const open = async (page: Page) => {
  await page.goto('/scenarios/order-form');
  await expect(page.getByTestId('framework')).toBeVisible();
  const country = page.getByRole('combobox', { name: 'Country' });
  await expect(country).toBeVisible();
  return { country, out: (id: string) => page.getByTestId(id) };
};

test.describe('ui-combobox in a form', () => {
  test('filters as the user types and picks the first match with Enter', async ({ page }) => {
    const { country, out } = await open(page);
    await country.fill('ger');
    await expect(page.getByRole('option')).toHaveText(['Germany']);
    await expect(country).toHaveAttribute('aria-expanded', 'true');
    await expect(out('country-value')).toBeEmpty(); // typing alone changes nothing
    await country.press('Enter');
    await expect(country).toHaveValue('Germany');
    await expect(country).toHaveAttribute('aria-expanded', 'false');
    await expect(country).toBeFocused();
    await expect(out('country-value')).toHaveText('de');
    await expect(out('event-log')).toHaveText('input:country change:country');
  });

  test('opens with ArrowDown and moves the active option', async ({ page }) => {
    const { country, out } = await open(page);
    await country.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(country).toHaveAttribute('aria-activedescendant', 'o1');
    await page.keyboard.press('Enter');
    await expect(out('country-value')).toHaveText('de');
    await expect(country).toBeFocused();
  });

  test('picks an option with the pointer', async ({ page }) => {
    const { country, out } = await open(page);
    await country.click();
    await page.getByRole('option', { name: 'France' }).click();
    await expect(country).toHaveValue('France');
    await expect(out('country-value')).toHaveText('fr');
    await expect(out('event-log')).toHaveText('input:country change:country');
  });

  test('takes a value set from code without firing events', async ({ page }) => {
    const { country, out } = await open(page);
    await page.getByRole('button', { name: 'Fill from code' }).click();
    await expect(country).toHaveValue('Greece');
    await expect(out('country-value')).toHaveText('gr');
    await expect(out('event-log')).toBeEmpty();
  });

  test('is required after a submit attempt and submits the value', async ({ page }) => {
    const { country, out } = await open(page);
    await expect(country).toHaveAttribute('aria-invalid', 'false');
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(country).toHaveAttribute('aria-invalid', 'true');
    await expect(out('form-result')).toBeEmpty();
    await country.fill('aus');
    await country.press('Enter');
    await expect(country).toHaveAttribute('aria-invalid', 'false');
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(out('form-result')).toHaveText('country=at');
  });

  test('reset clears the control and the framework state', async ({ page }) => {
    const { country, out } = await open(page);
    await country.fill('fra');
    await country.press('Enter');
    await expect(out('country-value')).toHaveText('fr');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(country).toHaveValue('');
    await expect(out('country-value')).toBeEmpty();
  });
});
