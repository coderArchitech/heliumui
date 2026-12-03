// ui-button through each adapter (TDD §15): properties set from the framework, click events,
// and form submission (validates first, then submits with native FormData).
import { expect, test } from './fixtures.ts';

test.describe('ui-button', () => {
  test('sets properties from the framework and reports clicks', async ({ pilot }) => {
    await expect(pilot.disabled).toBeDisabled();
    await expect(pilot.submit).toBeEnabled();
    await pilot.submit.click();
    await expect(pilot.out('click-count')).toHaveText('1');
  });

  test('does not submit an invalid form', async ({ pilot }) => {
    await pilot.submit.click();
    await expect(pilot.out('click-count')).toHaveText('1');
    await expect(pilot.email).toBeFocused(); // focus moves to the first invalid control
    await expect(pilot.out('form-result')).toBeEmpty();
  });

  test('submits a valid form with its controls in FormData', async ({ pilot }) => {
    await pilot.fill.click();
    await pilot.submit.click();
    await expect(pilot.out('form-result')).toHaveText('{"email":"ada@example.com","terms":"on"}');
  });
});
