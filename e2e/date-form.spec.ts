// The date form scenario through each adapter: ui-date-picker as a React controlled component,
// with Angular Reactive Forms (UiSelectValueAccessor), Vue v-model and plain listeners in HTML.
// Typing in the locale's order and picking from the calendar, value binding both ways, events
// only on user input, focus, required/min validation, FormData on submit and form reset.
import { expect, test } from './fixtures.ts';

test.describe('ui-date-picker in a form', () => {
  test('commits a typed date on Enter and updates framework state', async ({ dates }) => {
    await dates.start.fill('11/26/2026');
    await expect(dates.out('start-value')).toBeEmpty(); // a draft until committed
    await dates.start.press('Enter');
    await expect(dates.out('start-value')).toHaveText('2026-11-26');
    await expect(dates.start).toHaveValue('11/26/2026');
    await expect(dates.start).toBeFocused();
    await expect(dates.out('event-log')).toHaveText('input:start change:start');
  });

  test('commits a typed date on blur', async ({ dates }) => {
    await dates.start.fill('2/3/2026');
    await dates.start.blur();
    await expect(dates.out('start-value')).toHaveText('2026-02-03');
    await expect(dates.start).toHaveValue('02/03/2026');
  });

  test('picks a date from the calendar with the pointer', async ({ dates }) => {
    await dates.fill.click();
    await dates.toggle.click();
    await expect(dates.dialog).toBeVisible();
    await expect(dates.toggle).toHaveAttribute('aria-expanded', 'true');
    await dates.day('Friday, November 27, 2026').click();
    await expect(dates.dialog).toBeHidden();
    await expect(dates.out('start-value')).toHaveText('2026-11-27');
    await expect(dates.start).toHaveValue('11/27/2026');
    await expect(dates.out('event-log')).toHaveText('input:start change:start');
  });

  test('opens with ArrowDown, moves by day and week, picks with Enter', async ({ dates }) => {
    await dates.fill.click();
    await dates.start.focus();
    await dates.page.keyboard.press('ArrowDown');
    const active = dates.day('Thursday, November 26, 2026');
    await expect(active).toBeFocused();
    await expect(active).toHaveAttribute('aria-selected', 'true');
    await dates.page.keyboard.press('ArrowRight');
    await dates.page.keyboard.press('ArrowDown');
    await expect(dates.day('Friday, December 4, 2026')).toBeFocused();
    await dates.page.keyboard.press('Enter');
    await expect(dates.dialog).toBeHidden();
    await expect(dates.start).toBeFocused(); // focus returns to the text input
    await expect(dates.out('start-value')).toHaveText('2026-12-04');
    await expect(dates.out('event-log')).toHaveText('input:start change:start');
  });

  test('closes on Escape without changing the value', async ({ dates }) => {
    await dates.fill.click();
    await dates.toggle.click();
    await dates.page.keyboard.press('ArrowLeft');
    await dates.page.keyboard.press('Escape');
    await expect(dates.dialog).toBeHidden();
    await expect(dates.toggle).toBeFocused();
    await expect(dates.out('start-value')).toHaveText('2026-11-26');
    await expect(dates.out('event-log')).toBeEmpty();
  });

  test('takes a value set from code without firing events', async ({ dates }) => {
    await dates.fill.click();
    await expect(dates.start).toHaveValue('11/26/2026');
    await expect(dates.out('start-value')).toHaveText('2026-11-26');
    await expect(dates.out('event-log')).toBeEmpty();
  });

  test('is required and checks min, after a submit attempt', async ({ dates }) => {
    await expect(dates.start).toHaveAttribute('aria-invalid', 'false');
    await dates.submit.click();
    await expect(dates.start).toHaveAttribute('aria-invalid', 'true');
    await expect(dates.out('form-result')).toBeEmpty();
    await dates.start.fill('12/31/2025'); // before min
    await dates.start.press('Enter');
    await expect(dates.start).toHaveAttribute('aria-invalid', 'true');
    await dates.start.fill('not a date');
    await dates.start.press('Enter');
    await expect(dates.start).toHaveAttribute('aria-invalid', 'true');
    await dates.start.fill('1/1/2026');
    await dates.start.press('Enter');
    await expect(dates.start).toHaveAttribute('aria-invalid', 'false');
  });
});

test.describe('date form', () => {
  test('submits the ISO date in FormData', async ({ dates }) => {
    await dates.start.fill('3/14/2026');
    await dates.start.press('Enter');
    await dates.submit.click();
    await expect(dates.out('form-result')).toHaveText('start=2026-03-14');
  });

  test('submits a value set from code', async ({ dates }) => {
    await dates.fill.click();
    await dates.submit.click();
    await expect(dates.out('form-result')).toHaveText('start=2026-11-26');
  });

  test('resets the picker and the framework state', async ({ dates }) => {
    await dates.submit.click(); // show the error first; reset clears it
    await dates.start.fill('5/1/2026');
    await dates.start.press('Enter');
    await expect(dates.out('start-value')).toHaveText('2026-05-01');
    await dates.reset.click();
    await expect(dates.start).toHaveValue('');
    await expect(dates.out('start-value')).toBeEmpty();
    await expect(dates.start).toHaveAttribute('aria-invalid', 'false');
    await dates.start.fill('6/2/2026');
    await dates.start.press('Enter');
    await dates.submit.click();
    await expect(dates.out('form-result')).toHaveText('start=2026-06-02');
  });
});
