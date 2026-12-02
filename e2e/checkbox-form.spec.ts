// ui-checkbox through each adapter: checked binding (React controlled, Angular ngModel, Vue
// v-model, plain listeners), events only on user input, and the required state.
import { expect, test } from './fixtures.ts';

test.describe('ui-checkbox in a form', () => {
  test('updates framework state when the user toggles it', async ({ pilot }) => {
    await pilot.terms.click();
    await expect(pilot.terms).toBeChecked();
    await expect(pilot.out('terms-value')).toHaveText('true');
    await expect(pilot.out('event-log')).toHaveText('change:terms');
    await pilot.terms.press('Space');
    await expect(pilot.terms).not.toBeChecked();
    await expect(pilot.out('terms-value')).toHaveText('false');
  });

  test('takes checked set from code without firing events', async ({ pilot }) => {
    await pilot.fill.click();
    await expect(pilot.terms).toBeChecked();
    await expect(pilot.out('terms-value')).toHaveText('true');
    await expect(pilot.out('event-log')).toBeEmpty();
  });

  test('is required: blocks the submit until checked', async ({ pilot }) => {
    await pilot.email.fill('ada@example.com');
    await pilot.email.press('Enter'); // implicit submission through the submit button
    await expect(pilot.terms).toHaveAttribute('aria-invalid', 'true');
    await expect(pilot.out('form-result')).toBeEmpty();
    await pilot.terms.check();
    // Keyboard, not a click: see the next test (the stale error shifts the layout on blur).
    await pilot.terms.press('Tab');
    await expect(pilot.submit).toBeFocused();
    await pilot.page.keyboard.press('Enter');
    await expect(pilot.out('form-result')).toHaveText('{"email":"ada@example.com","terms":"on"}');
  });

  test('clears its error as soon as it is checked', async ({ pilot }) => {
    test.fail(
      true,
      'Known bug (S2 report): FormAssociated syncs validity after render, so the stale message stays until the next update (blur).',
    );
    await pilot.submit.click();
    await expect(pilot.terms).toHaveAttribute('aria-invalid', 'true');
    await pilot.terms.check();
    await expect(pilot.terms).toHaveAttribute('aria-invalid', 'false', { timeout: 2000 });
  });
});
