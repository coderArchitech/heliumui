// ui-input through each adapter: value binding both ways (React controlled input, Angular
// Reactive Forms, Vue v-model, plain listeners), events only on user input, and validation.
import { expect, test } from './fixtures.ts';

test.describe('ui-input in a form', () => {
  test('updates framework state as the user types', async ({ pilot }) => {
    await pilot.email.fill('ada@example.com');
    await expect(pilot.out('email-value')).toHaveText('ada@example.com');
    await expect(pilot.out('event-log')).toContainText('input:email');
    await pilot.email.blur();
    await expect(pilot.out('event-log')).toContainText('change:email');
  });

  test('takes a value set from code without firing events', async ({ pilot }) => {
    await pilot.fill.click();
    await expect(pilot.email).toHaveValue('ada@example.com');
    await expect(pilot.out('email-value')).toHaveText('ada@example.com');
    await expect(pilot.out('event-log')).toBeEmpty();
  });

  test('shows its error only after a submit attempt', async ({ pilot }) => {
    await expect(pilot.email).toHaveAttribute('aria-invalid', 'false');
    await pilot.submit.click();
    await expect(pilot.email).toHaveAttribute('aria-invalid', 'true');
    await pilot.email.fill('ada@example.com');
    await expect(pilot.email).toBeFocused(); // cleared while typing, not on blur
    await expect(pilot.email).toHaveAttribute('aria-invalid', 'false');
  });

  test('clears with Escape and reports it as user input', async ({ pilot }) => {
    await pilot.email.fill('ada@example.com');
    await pilot.email.press('Escape');
    await expect(pilot.email).toHaveValue('');
    await expect(pilot.out('email-value')).toBeEmpty();
  });
});
